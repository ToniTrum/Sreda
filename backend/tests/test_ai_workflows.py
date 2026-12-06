"""Isolated API regression tests; never uses the configured production database."""
import os
os.environ.setdefault("POSTGRES_USER", "test")
os.environ.setdefault("POSTGRES_PASSWORD", "test")
os.environ.setdefault("POSTGRES_DB", "test")
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["LLM_API_KEY"] = ""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from app.core.database import Base, get_db
from app.ai.router import router as ai_router
from app.ai.audio import router as audio_router
from app.learning.router import router as learning_router
from app.ai import exam, generation, service, audio
from app.ai.models import ExamSession
from app.learning.models import Material, LearningBlock, Task, EmployeeRoadmapStep, Attempt
from app.users.models import User


@pytest.fixture
def api():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        db.add(User(id="employee", full_name="Test", role="employee"))
        db.add(Material(id="source", title="Регламент", raw_text="Перед работой проверьте оборудование. При неисправности остановите работу.", sections=[]))
        db.flush()
        db.add(LearningBlock(id="block", title="Безопасная работа", module_title="Безопасность", block_type="practice", theory_markdown="Проверьте оборудование. При неисправности остановите работу.", source_material_id="source"))
        db.flush()
        db.add(Task(id="exam", block_id="block", task_type="oral_exam", competency_id="safety", question="Что делать до начала работы?", payload={}, reference_answer={"key_points": ["Проверить оборудование"]}, criteria=["Проверка оборудования"], max_attempts=2))
        db.add(EmployeeRoadmapStep(employee_id="employee", block_id="block", order_index=0, status="available"))
        db.commit()
    app = FastAPI()
    for router in (ai_router, audio_router, learning_router):
        app.include_router(router, prefix="/api/v1")
    def override():
        with Session(engine) as db:
            yield db
    app.dependency_overrides[get_db] = override
    with TestClient(app) as client:
        yield client, engine
    engine.dispose()


def start(client):
    result = client.post("/api/v1/ai/oral-exam/start", json={"employee_id": "employee", "task_id": "exam"})
    assert result.status_code == 201, result.text
    return result.json()


def response(score=90, **kwargs):
    return dict(action="finish", reply="Экзамен завершён", score=score, passed=score>=70,
                summary="Проверка оборудования усвоена", mistakes=[], study_recommendations=[], **kwargs)


def test_exam_roundtrip_idempotency_report_and_context(api, monkeypatch):
    client, engine = api
    calls = []
    def llm(system, prompt, **kwargs):
        calls.append(prompt)
        return response()
    monkeypatch.setattr(exam, "call_llm_json", llm)
    state = start(client)
    assert start(client)["session_id"] == state["session_id"]
    url = "/api/v1/ai/oral-exam/" + state["session_id"]
    body = {"answer_text": "Проверю оборудование перед работой", "expected_turn": 0}
    result = client.post(url + "/answer", json=body)
    assert result.status_code == 200, result.text
    assert result.json()["passed"] is True
    assert client.post(url + "/answer", json=body).json()["attempt_id"] == result.json()["attempt_id"]
    assert client.get(url).json()["messages"] == result.json()["messages"]
    report = client.get("/api/v1/employees/employee/report").json()
    assert report["total_attempts"] == 1
    assert report["attempts"][0]["user_answer"]["transcript"][1]["text"] == body["answer_text"]
    assert report["attempts"][0]["ai_feedback"]["summary"] == "Проверка оборудования усвоена"
    assert report["completed_steps"] == 1
    assert "При неисправности остановите работу" in calls[-1]


@pytest.mark.parametrize("bad", [None, {"reply": "bad", "action": "finish", "score": "90"}, {"reply": "bad", "action": "invalid"}])
def test_unavailable_or_malformed_exam_does_not_consume_attempt(api, monkeypatch, bad):
    client, engine = api
    monkeypatch.setattr(exam, "call_llm_json", lambda *a, **k: None)
    state = start(client)
    monkeypatch.setattr(exam, "call_llm_json", lambda *a, **k: bad)
    result = client.post(f"/api/v1/ai/oral-exam/{state['session_id']}/answer", json={"answer_text": "x"*100, "expected_turn": 0})
    assert result.status_code in (502, 503)
    with Session(engine) as db:
        assert db.query(Attempt).count() == 0
        assert db.get(ExamSession, state["session_id"]).turn_count == 0


def test_follow_up_retry_is_not_next_answer(api, monkeypatch):
    client, engine = api
    monkeypatch.setattr(exam, "call_llm_json", lambda *a, **k: {"action": "follow_up", "reply": "Что проверить?"})
    state = start(client)
    url = f"/api/v1/ai/oral-exam/{state['session_id']}/answer"
    body = {"answer_text": "Проверю", "expected_turn": 0}
    assert client.post(url, json=body).json()["turn_count"] == 1
    assert client.post(url, json=body).json()["turn_count"] == 1
    assert client.post(url, json={**body, "expected_turn": 2}).status_code == 409
    assert client.post(url, json={**body, "answer_text": "   ", "expected_turn": 1}).status_code == 400


def test_score_threshold_is_server_owned_and_attempt_limit(api, monkeypatch):
    client, engine = api
    invalid_pass = response(30)
    invalid_pass["passed"] = True
    monkeypatch.setattr(exam, "call_llm_json", lambda *a, **k: invalid_pass)
    for i in range(2):
        state = start(client)
        result = client.post(f"/api/v1/ai/oral-exam/{state['session_id']}/answer", json={"answer_text": "Ответ", "expected_turn": 0})
        assert result.json()["passed"] is False
    assert client.post("/api/v1/ai/oral-exam/start", json={"employee_id":"employee", "task_id":"exam"}).status_code == 400


def test_locked_and_unassigned_exam(api):
    client, engine = api
    with Session(engine) as db:
        row = db.query(EmployeeRoadmapStep).first()
        row.status = "locked"
        db.commit()
    assert client.post("/api/v1/ai/oral-exam/start", json={"employee_id":"employee", "task_id":"exam"}).status_code == 403
    with Session(engine) as db:
        db.query(EmployeeRoadmapStep).delete()
        db.commit()
    assert client.post("/api/v1/ai/oral-exam/start", json={"employee_id":"employee", "task_id":"exam"}).status_code == 403


def test_open_answer_outage_is_not_heuristic_pass(api, monkeypatch):
    client, engine = api
    monkeypatch.setattr(service, "call_llm_json", lambda *a, **k: None)
    result = client.post("/api/v1/tasks/exam/submit", json={"employee_id":"employee", "user_answer":{"text":"руководитель согласование 300 "*10}})
    assert result.status_code == 503
    with Session(engine) as db:
        assert db.query(Attempt).count() == 0


def test_audio_limits_and_provider_failure(api, monkeypatch):
    client, _ = api
    assert client.post("/api/v1/ai/transcribe", files={"file":("x.exe",b"audio")}).status_code == 415
    assert client.post("/api/v1/ai/transcribe", files={"file":("x.webm",b"")}).status_code == 413
    monkeypatch.setattr(audio.settings, "STT_API_KEY", "")
    monkeypatch.setattr(audio.settings, "LLM_API_KEY", "")
    assert client.post("/api/v1/ai/transcribe", files={"file":("x.webm",b"audio")}).status_code == 503


def test_audio_success(api, monkeypatch):
    client, _ = api
    class FakeClient:
        def __init__(self, **kw): self.audio = self; self.transcriptions = self
        def __enter__(self): return self
        def __exit__(self, *a): pass
        def create(self, **kw):
            assert kw["file"][1] == b"audio"
            return type("Transcript", (), {"text":" Проверю оборудование "})()
    monkeypatch.setattr(audio.settings, "STT_API_KEY", "test")
    monkeypatch.setattr(audio, "OpenAI", FakeClient)
    assert client.post("/api/v1/ai/transcribe", files={"file":("x.webm",b"audio")}).json() == {"text":"Проверю оборудование"}

def draft_task(kind="single_choice", id="new-task"):
    payload = {"options":[{"id":"a", "text":"Проверить оборудование"},{"id":"b", "text":"Начать сразу"}]}
    reference = {"selected":"a"}
    if kind == "sequence":
        payload = {"items":[{"id":"b","text":"Начать работу"},{"id":"a","text":"Проверить оборудование"}]}
        reference = {"order":["a","b"]}
    if kind in ("case", "oral_exam"):
        payload = {"hint":"Используйте регламент"}
        reference = {"key_points":["Остановить работу при неисправности"]}
    return {"id":id,"task_type":kind,"competency_id":"safety","question":"Как действовать?","payload":payload,"reference_answer":reference,"criteria":["Соответствие регламенту"]}


def draft_block(id="new-block"):
    return {"id":id,"module_title":"Безопасность","title":"Перед работой","block_type":"practice","theory_markdown":"Проверьте оборудование.","source_section":"Страница 1","tasks":[draft_task(kind, "new-"+kind) for kind in ("single_choice","sequence","case","oral_exam")]}


def test_generation_preview_publish_exactly_once_and_employee_contract(api, monkeypatch):
    client, engine = api
    prompts=[]
    def llm(system, prompt, **kwargs):
        prompts.append(prompt)
        return {"blocks":[draft_block()]}
    monkeypatch.setattr(generation, "call_llm_json", llm)
    preview=client.post("/api/v1/ai/generate-blocks",json={"material_id":"source","instructions":"Нужны разные задания"})
    assert preview.status_code == 200, preview.text
    assert "При неисправности остановите работу." in prompts[0]
    assert "Нужны разные задания" in prompts[0]
    with Session(engine) as db:
        assert db.query(LearningBlock).count() == 1
    body={"material_id":"source","blocks":preview.json()["blocks"]}
    for _ in range(2):
        published=client.post("/api/v1/ai/publish-blocks",json=body)
        assert published.status_code == 200, published.text
        assert published.json()["blocks"] == body["blocks"]
    assert len(prompts) == 1
    block=client.get("/api/v1/blocks/"+body["blocks"][0]["id"]).json()
    assert len(block["tasks"]) == 4
    assert all("reference_answer" not in t for t in block["tasks"])
    with Session(engine) as db:
        assert db.query(LearningBlock).count() == 2
        assert db.query(Task).count() == 5


@pytest.mark.parametrize("kind,ref",[("single_choice",{"selected":"unknown"}),("sequence",{"order":["a","a"]}),("sequence",{"order":[{},"a"]}),("case",{}),("oral_exam",{"key_points":[]})])
def test_invalid_template_rejected_without_writes(api, kind, ref):
    client, engine=api
    block=draft_block()
    task=draft_task(kind)
    task["reference_answer"]=ref
    block["tasks"]=[task]
    result=client.post("/api/v1/ai/publish-blocks",json={"material_id":"source","blocks":[block]})
    assert result.status_code == 422, result.text
    with Session(engine) as db: assert db.query(LearningBlock).count() == 1


def test_publish_rolls_back_whole_batch_on_conflict(api):
    client,engine=api
    second=draft_block("conflict")
    second["tasks"]=[draft_task(id="exam")]
    result=client.post("/api/v1/ai/publish-blocks",json={"material_id":"source","blocks":[draft_block(),second]})
    assert result.status_code == 409, result.text
    with Session(engine) as db:
        assert db.query(LearningBlock).count() == 1
        assert db.query(Task).count() == 1


@pytest.mark.parametrize("bad",[None,{}, {"blocks":[{"tasks":None}]}, {"blocks":[draft_block(),draft_block()]}])
def test_generation_outage_or_invalid_output_never_publishes(api,monkeypatch,bad):
    client,engine=api
    monkeypatch.setattr(generation,"call_llm_json",lambda *a,**k:bad)
    result=client.post("/api/v1/ai/generate-blocks",json={"material_id":"source","max_blocks":1,"save_to_db":True})
    assert result.status_code in (502,503), result.text
    with Session(engine) as db: assert db.query(LearningBlock).count() == 1


def test_upload_empty_invalid_pdf_and_text(api):
    client,_=api
    assert client.post("/api/v1/materials/upload",files={"file":("x.pdf",b"broken")}).status_code == 400
    assert client.post("/api/v1/materials/upload",files={"file":("x.txt",b"")}).status_code == 400
    result=client.post("/api/v1/materials/upload",files={"file":("lesson.txt","Проверьте оборудование до начала работы. При неисправности прекратите работу.".encode())})
    assert result.status_code == 201
    assert "прекратите работу" in result.json()["raw_text"]


def test_document_over_limit_not_silently_truncated(api,monkeypatch):
    client,engine=api
    with Session(engine) as db:
        db.get(Material,"source").raw_text="А"*60001
        db.commit()
    def forbidden(*args,**kwargs): raise AssertionError("Must not call LLM")
    monkeypatch.setattr(generation,"call_llm_json",forbidden)
    assert client.post("/api/v1/ai/generate-blocks",json={"material_id":"source"}).status_code == 422


def test_ocr_preserves_page_numbers_in_mixed_pdf(api, monkeypatch):
    from app.learning import parser
    from io import BytesIO
    from fastapi import UploadFile
    class Page:
        def __init__(self, text): self.text=text; self.images=["scan"] if not text else []
        def extract_text(self): return self.text
    class Reader:
        def __init__(self, *args):
            self.pages=[Page("Первый раздел содержит встроенный текст и правила работы."),Page("")]
    seen=[]
    def ocr(raw, numbers):
        seen.extend(numbers)
        return {2:"Второй раздел распознан со скана. Последние требования документа."}
    monkeypatch.setattr(parser,"PdfReader",Reader)
    monkeypatch.setattr(parser,"recognize_pdf_pages",ocr)
    text, sections=parser.parse_document_upload(UploadFile(filename="mixed.pdf",file=BytesIO(b"fake")))
    assert seen == [2]
    assert "Последние требования документа" in text
    assert sections[1]["title"] == "Страница 2"


def test_no_correctness_flags_leak_in_generated_payload(api):
    client,_=api
    block=draft_block()
    block["tasks"][0]["payload"]["options"][0]["correct"]=True
    assert client.post("/api/v1/ai/publish-blocks",json={"material_id":"source","blocks":[block]}).status_code == 422


def test_legacy_exam_answer_contract_remains_valid(api, monkeypatch):
    client,_=api
    monkeypatch.setattr(exam,"call_llm_json",lambda *a,**k:response())
    state=start(client)
    assert client.post(f"/api/v1/ai/oral-exam/{state['session_id']}/answer",json={"answer_text":"Проверю оборудование"}).status_code == 200
