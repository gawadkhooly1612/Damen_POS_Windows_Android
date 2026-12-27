import uvicorn

if __name__ == "__main__":
    # Loopback only. Never bind this local-first build to 0.0.0.0.
    uvicorn.run("damen_pos.main:app", host="127.0.0.1", port=8765, reload=False, access_log=False)
