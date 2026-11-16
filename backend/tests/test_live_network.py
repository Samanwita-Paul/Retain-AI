"""Live TCP network test for Retain-AI FastAPI backend."""
import os
import socket
import subprocess
import time
import sys
import httpx
import pytest

def get_free_port():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    return port

def test_live_network_api():
    """Start uvicorn on dynamic port and execute network requests over actual HTTP socket."""
    port = get_free_port()
    backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    env = os.environ.copy()
    env["PYTHONPATH"] = backend_dir

    cmd = [
        sys.executable,
        "-m",
        "uvicorn",
        "app.main:app",
        "--host",
        "127.0.0.1",
        "--port",
        str(port),
    ]
    proc = subprocess.Popen(cmd, cwd=backend_dir, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    base_url = f"http://127.0.0.1:{port}"

    try:
        # Wait for server to bind
        client = httpx.Client(base_url=base_url, timeout=10.0)
        ready = False
        for _ in range(40):
            try:
                r = client.get("/api/health")
                if r.status_code == 200:
                    ready = True
                    break
            except Exception:
                time.sleep(0.2)

        if not ready:
            poll_res = proc.poll()
            out, err = proc.communicate(timeout=2)
            raise RuntimeError(f"Server not ready (exit={poll_res}). Out: {out.decode()} Err: {err.decode()}")

        # 1. Dev bypass login via HTTP network request
        login_resp = client.post("/api/auth/dev-bypass?role=student")
        assert login_resp.status_code == 200
        token = login_resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. Get Me
        me_resp = client.get("/api/auth/me", headers=headers)
        assert me_resp.status_code == 200
        assert me_resp.json()["email"] == "student@retain.ai"

        # 3. Get Subjects
        subj_resp = client.get("/api/subjects", headers=headers)
        assert subj_resp.status_code == 200
        subjects = subj_resp.json()
        assert len(subjects) >= 4, f"Expected at least 4 subjects, got {len(subjects)}"

        # 4. Get Quiz
        quiz_resp = client.get("/api/quiz/1", headers=headers)
        assert quiz_resp.status_code == 200
        questions = quiz_resp.json()
        assert len(questions) > 0

        # 5. Submit Attempt
        q = questions[0]
        att_resp = client.post(
            "/api/attempt",
            headers=headers,
            json={
                "question_id": q["id"],
                "selected_option": "A",
                "response_time_seconds": 12.0,
                "confidence": 4,
                "attempt_type": "practice",
            },
        )
        assert att_resp.status_code == 201
        att_data = att_resp.json()
        assert "is_correct" in att_data
        assert att_data["confidence"] == 4

        # 6. Revision Lifecycle
        rev_start = client.post(
            "/api/revision/start",
            headers=headers,
            json={"concept_id": 1, "revision_type": "concept_review", "notes": "Live network test"},
        )
        assert rev_start.status_code == 201
        session_id = rev_start.json()["id"]

        rev_comp = client.post(
            f"/api/revision/{session_id}/complete",
            headers=headers,
            json={"duration_seconds": 120.0, "notes": "Completed test session"},
        )
        assert rev_comp.status_code == 200

        # 7. Revision Queue
        q_resp = client.get("/api/revision-queue", headers=headers)
        assert q_resp.status_code == 200

        # 8. Analytics & Recent Activity
        sum_resp = client.get("/api/analytics/summary", headers=headers)
        assert sum_resp.status_code == 200

        act_resp = client.get("/api/analytics/recent-activity", headers=headers)
        assert act_resp.status_code == 200
        acts = act_resp.json()
        assert len(acts) > 0

        # 9. Admin bypass & dataset export
        admin_login = client.post("/api/auth/dev-bypass?role=admin")
        assert admin_login.status_code == 200
        admin_token = admin_login.json()["access_token"]
        admin_headers = {"Authorization": f"Bearer {admin_token}"}

        pilot_resp = client.get("/api/admin/pilot-quality", headers=admin_headers)
        assert pilot_resp.status_code == 200

        export_resp = client.get("/api/admin/export?format=json", headers=admin_headers)
        assert export_resp.status_code == 200
        assert "attempts" in export_resp.json()

        print("\nAll live HTTP network socket tests PASSED successfully!")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()
