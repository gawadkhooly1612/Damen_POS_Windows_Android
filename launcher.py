import os,sys,shutil,subprocess,threading,ctypes,http.server
PORT=47615
base=getattr(sys,'_MEIPASS',os.path.join(os.path.dirname(os.path.abspath(__file__)),'app','src','main','assets'))
page=open(os.path.join(base,'index.html'),'rb').read()
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s):
        if s.headers.get('Host')!=f'127.0.0.1:{PORT}' or s.path!='/': return s.send_error(404)
        s.send_response(200);s.send_header('Content-Type','text/html; charset=utf-8');s.send_header('Content-Length',str(len(page)));s.end_headers();s.wfile.write(page)
    def log_message(s,*a):pass
class S(http.server.ThreadingHTTPServer): allow_reuse_address=False
def msg(t): ctypes.windll.user32.MessageBoxW(0,t,'Damen POS Manager',0)
def main():
    found=[p for v in ('ProgramFiles','ProgramFiles(x86)','LOCALAPPDATA') if os.environ.get(v) and os.path.exists(p:=os.path.join(os.environ[v],'Google','Chrome','Application','chrome.exe'))]
    browser=found[0] if found else shutil.which('chrome')
    if not browser: return msg('لم يتم العثور على Google Chrome')
    try: srv=S(('127.0.0.1',PORT),H)
    except OSError: return msg('البرنامج مفتوح بالفعل، أو المنفذ مستخدم')
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    data=os.path.join(os.environ['LOCALAPPDATA'],'DamenPOS')
    subprocess.run([browser,f'--app=http://127.0.0.1:{PORT}/',f'--user-data-dir={data}','--no-first-run','--disable-background-mode'])
    srv.shutdown()
if __name__=='__main__': main()
