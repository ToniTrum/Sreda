"""Run after `python -m app.seed` against an isolated test database."""
from fastapi.testclient import TestClient
from app.main import app


def test_employee_flow():
    with TestClient(app) as client:
        employees = client.get('/api/v1/users?role=employee').json()
        assert len(employees) >= 3
        roadmap = client.get('/api/v1/employees/emp-1/roadmap').json()
        assert roadmap['total_steps'] == len(roadmap['steps'])
        assert client.get('/api/v1/employees/emp-3/roadmap').json()['total_steps'] != roadmap['total_steps']
        assert [x['order_index'] for x in roadmap['steps']] == sorted(x['order_index'] for x in roadmap['steps'])
        block = client.get('/api/v1/blocks/' + roadmap['steps'][0]['block_id']).json()
        assert block['tasks']
        assert client.get('/api/v1/company/diagram').status_code == 200
        assert client.put('/api/v1/company/diagram', json={'title': 'test', 'nodes': [], 'edges': []}).status_code in (403, 503)
        assert len(client.get('/api/v1/company/departments').json()) >= 4
        assert len(client.get('/api/v1/company/colleagues').json()) >= len(employees)
        assert client.post('/api/v1/company/events', json={'employee_id': 'emp-1', 'event': 'page_view', 'metadata': {'page': 'today'}}).status_code == 201
