"""Offline HTTP integration against the actual router, ORM and schema validation."""
import copy
import json
import os
import unittest
from dataclasses import replace
from unittest.mock import patch

for key in ("POSTGRES_USER", "POSTGRES_PASSWORD", "POSTGRES_DB"):
    os.environ.setdefault(key, "test")

import httpx
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.ai import schemas as s
from app.ai.context import DEMO, catalog
from app.ai.examples import choice, draft, examples, source, task_request
from app.ai.models import Attempt, Practice
from app.ai.provider import CompatibleProvider, provider
from app.core.config import settings
from app.core.database import get_db
from app.main import app


class FakeProvider:
    def __init__(self):
        self.calls = []
        self.responses = {mode: copy.deepcopy(examples[path][1]) for mode, path in
                          [("blocks", "generate-blocks"), ("route", "generate-route"),
                           ("task", "generate-task"), ("chat", "chat")]}
        repeat = copy.deepcopy(draft)
        repeat.update(question="При лимите 100 тысяч и сроке пять дней какое новое предложение выбрать?",
                      options=[dict(id="a", text="99 тысяч, 5 дней"), dict(id="b", text="101 тысяча, 5 дней")])
        self.responses["repeat"] = dict(task_draft=repeat, warnings=[], explanation="Выбранное предложение превышает бюджет. Сверьте обе границы.", weak_topics=["selection"])

    def generate(self, mode, data, schema):
        self.calls.append((mode, data))
        return schema.model_validate(self.responses[mode])


class ApiTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        self.addCleanup(engine.dispose)
        self.enterContext(patch("app.main.engine", engine))
        self.enterContext(patch.object(settings, "AI_DEMO_MODE", True))
        self.enterContext(patch.object(settings, "AI_ENABLED", False))

        def session():
            with Session(engine) as db:
                yield db

        self.engine = engine
        self.fake = FakeProvider()
        self.enterContext(patch.dict(app.dependency_overrides, {provider: lambda: self.fake, get_db: session}))
        self.client = self.enterContext(TestClient(app))

    def post(self, path, body=None, actor="demo-editor", code=200):
        if body is None:
            body = examples[path][0]
        r = self.client.post("/api/v1/ai/"+path, json=body, headers={"X-Demo-Actor": actor})
        self.assertEqual(code, r.status_code, r.text)
        return r.json()

    def assign(self, body=draft, owner="demo-employee"):
        params = dict(task_request, type=body["type"], employee_id=owner, task_draft=body)
        return self.post("assign-task", params, code=201)

    def test_synthetic_learning_cycle(self):
        block = self.post("generate-blocks")["blocks"][0]
        self.assertEqual(block["sources"], [source])
        # The learning module has no approval API. A fixture accepts the generated
        # title and competencies and assigns the resulting lesson to this route.
        approved = replace(DEMO.lessons["demo-budget"], title=block["title"],
                           competencies=tuple(block["competency_ids"]))
        app.dependency_overrides[catalog] = lambda: replace(DEMO, lessons={**DEMO.lessons, "demo-budget": approved})
        self.assertEqual("demo-budget", self.post("generate-route")["route_draft"]["steps"][0]["block_id"])
        generated = self.post("generate-task")
        assigned = self.assign(generated["task_draft"])
        self.assertEqual(assigned["task"], choice)
        owner = "demo-employee"
        response = self.client.get("/api/v1/ai/tasks/"+assigned["task_id"], headers={"X-Demo-Actor": owner})
        self.assertEqual(assigned, response.json())
        req = dict(task_id=assigned["task_id"], attempt_id="first", answer="b")
        self.assertEqual(0, self.post("evaluate", req, owner)["evaluation"]["score"])
        self.post("evaluate", req, owner)
        self.post("evaluate", dict(req, answer="a"), owner, 409)
        repeat = self.post("remediate", {"attempt_id": "first"}, owner)["next_task"]
        self.assertEqual(repeat, self.post("remediate", {"attempt_id": "first"}, owner)["next_task"])
        self.assertNotIn("correct_option_id", repeat["task"])
        self.assertEqual("selection", repeat["task"]["competency_id"])
        second = dict(task_id=repeat["task_id"], attempt_id="second", answer="a")
        self.post("evaluate", dict(second, attempt_id="first"), owner, 409)
        self.assertEqual(100, self.post("evaluate", second, owner)["evaluation"]["score"])
        self.assertIsNone(self.post("remediate", {"attempt_id": "second"}, owner)["next_task"])
        report = self.post("report")
        self.assertIn("2", report["summary"])
        self.assertIn("1", report["recommendations"][0]["reason"])
        self.assertEqual(["blocks", "route", "task", "repeat"], [c[0] for c in self.fake.calls])
        with Session(self.engine) as db:
            self.assertEqual(2, db.scalar(select(func.count()).select_from(Attempt)))
            self.assertEqual(2, db.scalar(select(func.count()).select_from(Practice)))

    def test_route_uses_only_requested_employee_history(self):
        for name, answer in [("demo-employee", "b"), ("demo-trainee", "a")]:
            task = self.assign(owner=name)
            self.post("evaluate", dict(task_id=task["task_id"], attempt_id="1", answer=answer), name)
        params = dict(examples["generate-route"][0], employee_id="demo-employee")
        self.post("generate-route", params)
        context = self.fake.calls[-1][1]
        self.assertEqual([dict(block_id="demo-budget", attempts=1, incorrect=1)], context["history"])
        self.assertNotIn("employee_id", context)

    def test_partial_coverage_and_context_bound(self):
        material = ("Срок — пять дней. " * 90 + "\n\n") * 45
        app.dependency_overrides[catalog] = lambda: replace(DEMO, materials={"demo-guide": material})
        result = self.post("generate-blocks")
        self.assertTrue(result["warnings"])
        self.assertEqual(24, len(self.fake.calls[-1][1]["materials"]))

    def test_empty_and_fabricated_sources(self):
        app.dependency_overrides[catalog] = lambda: replace(DEMO, materials={"demo-guide": " "})
        self.post("generate-blocks", code=422)
        del app.dependency_overrides[catalog]
        src = self.fake.responses["blocks"]["blocks"][0]["sources"][0]
        for field in ("material_id", "chunk_id", "excerpt"):
            with patch.dict(src, {field: "invented"}):
                self.post("generate-blocks", code=502)
        with Session(self.engine) as db:
            self.assertEqual(0, db.scalar(select(func.count()).select_from(Practice)))

    def test_route_and_gaps(self):
        self.post("generate-route", dict(role="unknown", block_ids=["demo-budget"]), code=404)
        self.post("generate-route", dict(role="purchaser", block_ids=["unknown"]), code=404)
        self.post("generate-route", dict(role="purchaser", block_ids=["demo-quality"]), code=422)
        steps = self.fake.responses["route"]["route_draft"]["steps"]
        steps.append(steps[0])
        self.post("generate-route", code=502)
        steps.pop()
        steps[0]["block_id"] = "alien"
        self.post("generate-route", code=502)
        result = self.post("check-route", dict(block_ids=["demo-budget"], required_topics=["качество", "охрана труда"]))
        self.assertEqual(["required", "possible"], [g["severity"] for g in result["gaps"]])
        self.assertEqual(["demo-quality"], result["suggested_blocks"])

    def test_roles_chat_and_errors(self):
        self.post("generate-task", actor="demo-employee", code=403)
        issued = self.assign()
        self.post("evaluate", dict(task_id=issued["task_id"], attempt_id="1", answer="a"), "demo-trainee", 404)
        self.post("evaluate", dict(task_id=issued["task_id"], attempt_id="1", answer="b"), "demo-employee")
        self.post("remediate", dict(attempt_id="1"), "demo-trainee", 404)
        self.post("chat", dict(block_id="demo-quality", message="Почему?"), "demo-trainee", 404)
        self.assertTrue(self.post("chat", dict(message="телескоп"), "demo-trainee")["suggest_mentor"])
        self.assertEqual([source], self.post("chat", actor="demo-employee")["sources"])
        self.assertNotIn("correct_option", str(self.fake.calls[-1]))
        self.fake.responses["chat"]["sources"][0]["excerpt"] = "Ложная цитата"
        self.post("chat", actor="demo-employee", code=502)

    def test_invalid_or_identical_repeat_is_not_saved(self):
        issued = self.assign()
        self.post("evaluate", dict(task_id=issued["task_id"], attempt_id="1", answer="b"), "demo-employee")
        self.fake.responses["repeat"]["task_draft"] = draft
        self.post("remediate", dict(attempt_id="1"), "demo-employee", 502)
        with Session(self.engine) as db:
            self.assertEqual(1, db.scalar(select(func.count()).select_from(Practice)))

    def test_sequence_and_rubric(self):
        common = {k:v for k,v in choice.items() if k != "options"}
        seq = dict(common, type="sequence", items=choice["options"], correct_order=["a","b"])
        case = dict(common, type="case", scenario="Осталось пять дней.", expected_arguments=["Проверить срок"],
                    rubric=[dict(id="time", description="Учитывает срок", max_points=4)])
        for body in [seq, case]:
            self.fake.responses["task"] = dict(task_draft=body)
            generated = self.post("generate-task", dict(task_request, type=body["type"]))
            issued = self.assign(generated["task_draft"])
            req = dict(task_id=issued["task_id"], attempt_id=body["type"])
            if body is seq:
                self.assertNotEqual(seq["correct_order"], [x["id"] for x in issued["task"]["items"]])
                self.post("evaluate", dict(req, answer=["b","b"]), "demo-employee", 422)
                result = self.post("evaluate", dict(req, answer=["a","b"]), "demo-employee")
                self.assertEqual(100, result["evaluation"]["score"])
            else:
                self.assertFalse({"rubric","expected_arguments"} & issued["task"].keys())
                mark = dict(criterion_id="time", awarded_points=5, feedback="Нужна проверка.")
                self.fake.responses["case"] = dict(criteria_results=[mark], strengths=[], weak_topics=[],
                                                   feedback="Уточните срок.", requires_human_review=False)
                for patch_values in [dict(awarded_points=5), dict(awarded_points=1, criterion_id="alien"),
                                     dict(awarded_points=1, evidence_from_answer="invented")]:
                    with patch.dict(mark, patch_values):
                        self.post("evaluate", dict(req, answer="Проверю срок"), "demo-employee", 502)
                mark["awarded_points"] = 3
                result = self.post("evaluate", dict(req, answer="Проверю срок"), "demo-employee")["evaluation"]
                self.assertEqual((75, True, "pending_review"),
                                 (result["score"], result["requires_human_review"], result["status"]))
        with self.assertRaises(ValidationError):
            s.SequenceKey.model_validate(dict(seq, correct_order=["b","b"]))
        with self.assertRaises(ValidationError):
            s.ChoiceKey.model_validate(dict(draft, correct_option_id="z"))
        with self.assertRaises(ValidationError):
            s.CaseKey.model_validate(dict(case, rubric=[]))

    def test_material_aggregates(self):
        for owner in DEMO.assignments:
            task = self.assign(owner=owner)
            self.post("evaluate", dict(task_id=task["task_id"], attempt_id="1", answer="b"), owner)
        result = self.post("analyze-materials")
        self.assertEqual(2, result["findings"][0]["sample_size"])
        self.assertEqual(2, result["findings"][0]["employees_with_errors"])
        self.assertNotIn("demo-employee", str(result))
        self.post("report", dict(employee_id="nonexistent"), code=404)

    def test_openapi_and_startup_without_key(self):
        schema = self.client.get("/openapi.json").json()
        for path in examples:
            op = next(iter(schema["paths"]["/api/v1/ai/"+path].values()))
            self.assertTrue(op["description"])
            self.assertIn("example", op["responses"]["201" if path == "assign-task" else "200"]["content"]["application/json"])
        self.assertEqual(200, self.client.get("/health").status_code)
        self.assertEqual([], self.client.get("/api/v1/users").json())
        self.assertEqual(200, self.client.get("/api/v1/learning/ping").status_code)
        del app.dependency_overrides[provider]
        self.post("generate-task", code=503)
        self.assertEqual(401, self.client.post("/api/v1/ai/report", json=examples["report"][0]).status_code)
        with patch.object(settings, "AI_DEMO_MODE", False):
            self.post("report", code=503)


class ProviderTests(unittest.TestCase):
    def test_valid_completion_after_bounded_retry(self):
        sent = []
        def handler(req):
            sent.append(json.loads(req.content))
            if len(sent) == 1:
                return httpx.Response(503)
            content = json.dumps(examples["chat"][1])
            return httpx.Response(200, json={"choices": [{"message": {"content": content}}], "usage": {"total_tokens": 8}})
        with (patch.object(settings, "AI_ENABLED", True), patch.object(settings, "LLM_API_KEY", "synthetic-key"),
              patch.object(settings, "LLM_MAX_RETRIES", 1), httpx.Client(transport=httpx.MockTransport(handler)) as client):
            result = CompatibleProvider(client).generate("chat", {"message": "synthetic-instruction"}, s.Chat)
        self.assertEqual([source], result.model_dump()["sources"])
        self.assertEqual(2, len(sent))
        self.assertNotIn("synthetic-instruction", sent[0]["messages"][0]["content"])
        self.assertEqual("user", sent[0]["messages"][1]["role"])

    def test_transport(self):
        def timeout(request):
            raise httpx.ReadTimeout("sensitive")
        for handler, expected in [
            (timeout, 504), (lambda r: httpx.Response(429), 429), (lambda r: httpx.Response(500), 502),
            (lambda r: httpx.Response(200, json={"choices":[{"message":{"content":"sensitive"}}]}), 502),
            (lambda r: httpx.Response(200, json={}), 502),
            (lambda r: httpx.Response(200, json={"choices":[{"message":{"content":"{}"}}]}), 502),
        ]:
            with (patch.object(settings,"AI_ENABLED",True), patch.object(settings,"LLM_API_KEY","test"),
                  httpx.Client(transport=httpx.MockTransport(handler)) as client, self.assertRaises(HTTPException) as ctx):
                CompatibleProvider(client).generate("chat", {}, s.Chat)
            self.assertEqual(expected, ctx.exception.status_code)
            self.assertNotIn("sensitive", str(ctx.exception.detail))
