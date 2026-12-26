"""One way to start Chrome for every page check: headless, silent, offline, with an empty profile."""
flags=['--mute-audio','--disable-audio-output','--proxy-server=127.0.0.1:9','--disable-background-networking','--no-first-run']
def launch(pw):
 return pw.chromium.launch(channel='chrome',headless=True,args=flags)
# What the Mac app would keep on disk. Chrome can drop a file page's localStorage in a reload, and a tab's name survives one.
SHELF="""window.shelf={
 all(){try{return JSON.parse(window.name)}catch{return {}}},
 getItem(k){return this.all()[k]??null},
 setItem(k,v){window.name=JSON.stringify({...this.all(),[k]:String(v)})}
}
"""
