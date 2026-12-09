import json
import time
import urllib.request

origin = "http://127.0.0.1:9515"
def call(method, path, body=None):
    data = None if body is None else json.dumps(body).encode()
    request = urllib.request.Request(origin + path, data=data, method=method, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)["value"]
def main():
    options = {"args": ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--disable-background-networking", "--force-prefers-reduced-motion", "--window-size=1600,1000"]}
    session = call("POST", "/session", {"capabilities": {"alwaysMatch": {"browserName": "chrome","goog:chromeOptions":options}}})
    prefix = "/session/" + session["sessionId"]
    def op(path, body):
        return call("POST", prefix + path, body)
    def script(source):
        return op("/execute/sync", {"script":source, "args":[]})
    op("/url", {"url":"http://127.0.0.1:8210/qa-tour.html"})
    end = time.monotonic() + 100
    while time.monotonic() < end:
        state = script("return document.querySelector('#result').textContent")
        if state.startswith("PASS"):
            print(state, flush=True)
            break
        if state.startswith("FAIL"):
            raise RuntimeError(state)
        time.sleep(0.35)
    else:
        raise RuntimeError("Browser timeout: " + str(script("return [document.querySelector('iframe').src,document.querySelector('iframe').contentWindow.innerWidth]")))
    op("/url", {"url":"http://127.0.0.1:8210/judopulse/"})
    for width,height,key in [(1440,820,"DESKTOP"),(390,800,"MOBILE")]:
        op("/goog/cdp/execute", {"cmd":"Emulation.setDeviceMetricsOverride","params":{"width":width,"height":height,"deviceScaleFactor":1,"mobile":False}})
        time.sleep(.5)
        image = op("/goog/cdp/execute", {"cmd":"Page.captureScreenshot","params":{"format":"jpeg","quality":45,"clip":{"x":0,"y":0,"width":width,"height":height,"scale":.40}}})["data"]
        print("PULSE_PREVIEW_"+key+" "+image, flush=True)
    # Verify the generated site through its public Pages URL in the same Chrome session.
    public = "https://isohauki.github.io"
    revision = "?rev=9ca029f80544"
    for path in ["/judopulse/", "/en/judopulse/"]:
        op("/url", {"url": public + path + revision})
        assert script("return document.querySelectorAll('a[data-zoom]').length") == 12, path
        assert script("return document.querySelector('.desk')?.hidden") is False, path
        assert script("return document.querySelector('.kicker a').pathname") == path + "versions/0.84/", path
        op("/url", {"url": public + path + "versions/0.84/" + revision})
        assert "0.84" in script("return document.querySelector('h1').textContent"), path
    op("/goog/cdp/execute", {"cmd":"Emulation.setEmulatedMedia","params":{"features":[{"name":"prefers-reduced-motion","value":"no-preference"}]}})
    op("/url", {"url":public + "/judopulse/" + revision})
    assert script("return !window.matchMedia('(prefers-reduced-motion: reduce)').matches")
    assert script("return getComputedStyle(document.querySelector('.hero-media img')).animationName") == "ink-emerge"
    script("document.querySelector('.desk').scrollIntoView({block:'start', behavior:'instant'})")
    deadline = time.monotonic() + 24
    while time.monotonic() < deadline:
        if script("return parseInt(document.querySelector('[data-count]').textContent)") >= 3:
            break
        time.sleep(.5)
    else:
        raise RuntimeError("The live demo failed to advance in its visible tab")
    print("LIVE PAGES OK: both languages, release pages, animation and automatic match update", flush=True)
    call("DELETE", prefix)
main()
