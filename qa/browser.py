"""One way to start Chrome for every page check: headless, silent, offline, with an empty profile."""
flags=['--mute-audio','--disable-audio-output','--proxy-server=127.0.0.1:9','--disable-background-networking','--no-first-run']
def launch(pw):
 return pw.chromium.launch(channel='chrome',headless=True,args=flags)
