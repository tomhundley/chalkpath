import AppKit
import WebKit
import UniformTypeIdentifiers
import Darwin

let files = FileManager.default
// Only the installed identifier opens the real drawings. Every other build uses one fixed folder,
// so no part of an identifier ever becomes a path.
let bundleID = Bundle.main.bundleIdentifier ?? ""
#if CHALKPATH_TEST
let folder = "io.github.tomhundley.chalkpath.qa"
let appTitle = "Chalkpath QA"
#else
let appTitle = "Chalkpath"
let folder = bundleID == "io.github.tomhundley.chalkpath" ? "Chalkpath" : "io.github.tomhundley.chalkpath.other"
#endif
let home = files.urls(for:.applicationSupportDirectory, in:.userDomainMask)[0].appendingPathComponent(folder,isDirectory:true)
#if CHALKPATH_TEST
// The native check asks where this build keeps its files before it opens the app or touches a file.
if CommandLine.arguments.contains("--where") {print(home.path);exit(0)}
#endif
let inbox = home.appendingPathComponent("requests")
let outbox = home.appendingPathComponent("replies")
let document = home.appendingPathComponent("drawings.json")
let app = NSApplication.shared
typealias Dict = [String:Any]

// Settings stay in this app's preferences on this Mac, apart from the drawing library.
struct Settings {
    static let themes = ["system","light","dark"]
    static var theme:String {
        let value=UserDefaults.standard.string(forKey:"theme") ?? "system"
        return themes.contains(value) ? value : "system"
    }
    // Only a real true counts. bool(forKey:) would also accept text such as "typo" or the number 2.
    static var whiteBoard:Bool {
        guard let value=UserDefaults.standard.object(forKey:"whiteBoard") as? NSNumber,CFGetTypeID(value) == CFBooleanGetTypeID() else{return false}
        return value.boolValue
    }
    static func save(_ body:Dict) {
        guard let theme=body["theme"] as? String,themes.contains(theme),let white=body["whiteBoard"] as? Bool else{return}
        UserDefaults.standard.set(theme,forKey:"theme")
        UserDefaults.standard.set(white,forKey:"whiteBoard")
    }
    // Values come from the fixed list above, so they are safe to place in the script.
    static func install(in controller:WKUserContentController) {
        controller.removeAllUserScripts()
        controller.addUserScript(WKUserScript(source:"window.savedSettings={theme:'\(theme)',whiteBoard:\(whiteBoard)}",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        app.appearance = theme == "system" ? nil : NSAppearance(named:theme == "dark" ? .darkAqua : .aqua)
    }
}

final class CanvasWeb: WKWebView {
    override func acceptsFirstMouse(for event:NSEvent?) -> Bool { true }
    override func scrollWheel(with event:NSEvent) { super.scrollWheel(with:event) }
    override func magnify(with event:NSEvent) {
        let p = convert(event.locationInWindow,from:nil)
        evaluateJavaScript("surface.zoom(\(exp(event.magnification)),\(p.x),\(isFlipped ? p.y : bounds.height-p.y))")
    }
}
final class Studio:NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate,NSMenuItemValidation {
    var window:NSWindow!
    var view:CanvasWeb!
    var timer:Timer?
    var active:URL?
    var ready = false
    var unsaved = false
    var closing = false
    var lockFD:Int32 = -1
    func applicationDidFinishLaunching(_ note:Notification) {
        do {
            for url in [home,inbox,outbox] {try files.createDirectory(at:url,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])}
            lockFD = open(home.appendingPathComponent("board.lock").path, O_RDWR|O_CREAT, 0o600)
            guard lockFD >= 0, flock(lockFD,LOCK_EX|LOCK_NB) == 0 else { app.terminate(nil); return }
        } catch {fatal("Cannot open the local drawing folder."); return}
        menu()
        let screens=NSScreen.screens.sorted{ $0.visibleFrame.midX < $1.visibleFrame.midX }
        let display = screens.count % 2 == 1 ? screens[screens.count/2] : (NSScreen.main ?? screens[0])
        let frame=display.visibleFrame
        let tile=NSRect(x:floor(frame.midX),y:frame.minY,width:ceil(frame.width/2),height:frame.height)
        window=NSWindow(contentRect:tile,styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.isReleasedWhenClosed=false
        window.delegate=self
        window.title=appTitle
        window.titlebarAppearsTransparent=true
        window.titlebarSeparatorStyle = .none
        window.backgroundColor = NSColor(name:nil){ $0.bestMatch(from:[.aqua,.darkAqua]) == .darkAqua ? NSColor(srgbRed:0x19/255,green:0x1f/255,blue:0x2b/255,alpha:1) : .white }
        window.minSize=NSSize(width:520,height:450)
        window.setFrame(tile,display:false)
        let conf=WKWebViewConfiguration()
        conf.userContentController.add(self,name:"studio")
        Settings.install(in:conf.userContentController)
        view=CanvasWeb(frame:window.contentView!.bounds,configuration:conf)
        // Show the window color until the page paints, so Dark never opens with a white flash.
        if view.responds(to:NSSelectorFromString("_setDrawsBackground:")) {view.setValue(false,forKey:"drawsBackground")}
        view.navigationDelegate=self
        view.allowsBackForwardNavigationGestures=false
        window.contentView=view
        let page=Bundle.main.url(forResource:"index",withExtension:"html")!
        view.loadFileURL(page,allowingReadAccessTo:page.deletingLastPathComponent())
        window.orderFront(nil)
        timer=Timer.scheduledTimer(withTimeInterval:0.18,repeats:true){[weak self] _ in self?.poll()}
    }
    func menu() {
        let main=NSMenu()
        func section(_ title:String)->NSMenu {
            let item=NSMenuItem();main.addItem(item)
            let sub=NSMenu(title:title);item.submenu=sub;return sub
        }
        let a=section(appTitle)
        let settings=a.addItem(withTitle:"Settings…",action:#selector(openSettings(_:)),keyEquivalent:",")
        settings.target=self
        a.addItem(NSMenuItem.separator())
        a.addItem(withTitle:"Hide Chalkpath",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        a.addItem(withTitle:"Quit Chalkpath",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let f=section("File")
        func action(_ title:String, _ command:String, _ key:String="", _ shift:Bool=false) {
            let item=f.addItem(withTitle:title,action:#selector(fileAction(_:)),keyEquivalent:key)
            item.target=self; item.representedObject=command
            item.keyEquivalentModifierMask=shift ? [.command,.shift] : [.command]
        }
        action("New Drawing","new","n")
        action("New Tab","new","t")
        action("Open Drawings…","open","o")
        action("Close Tab","close","w")
        f.addItem(NSMenuItem.separator())
        action("Save Drawing","save","s")
        action("Save a Copy…","copy","s",true)
        action("Rename Drawing…","rename")
        action("Export PNG…","export","e",true)
        f.addItem(NSMenuItem.separator())
        action("Move Drawing to Trash…","delete")
        let e=section("Edit")
        for (i,name) in ["Cut","Copy","Paste","Select All"].enumerated() {
            e.addItem(withTitle:name,action:NSSelectorFromString(["cut:","copy:","paste:","selectAll:"][i]),keyEquivalent:["x","c","v","a"][i])
        }
        // The page owns the choice and saves it, so the menu, Settings and the top bar always agree.
        let v=section("View")
        for (title,theme) in [("System Appearance","system"),("Light","light"),("Dark","dark")] {
            let item=v.addItem(withTitle:title,action:#selector(chooseTheme(_:)),keyEquivalent:"")
            item.target=self;item.representedObject=theme
        }
        v.addItem(NSMenuItem.separator())
        v.addItem(withTitle:"Keep the Board White in Dark",action:#selector(toggleWhiteBoard(_:)),keyEquivalent:"").target=self
        app.mainMenu=main
    }
    @objc func fileAction(_ sender:NSMenuItem){
        guard ready,let command=sender.representedObject as? String else{return}
        view.evaluateJavaScript("library.command('\(command)')")
    }
    @objc func chooseTheme(_ sender:NSMenuItem){
        guard ready,let theme=sender.representedObject as? String,Settings.themes.contains(theme) else{return}
        view.evaluateJavaScript("prefs.set({theme:'\(theme)'})")
    }
    @objc func toggleWhiteBoard(_ sender:NSMenuItem){
        guard ready else{return}
        view.evaluateJavaScript("prefs.set({whiteBoard:!prefs.get().whiteBoard})")
    }
    // Runs each time the menu opens, so the check marks show what is saved.
    func validateMenuItem(_ item:NSMenuItem)->Bool {
        if item.action == #selector(chooseTheme(_:)) {item.state=item.representedObject as? String == Settings.theme ? .on : .off}
        if item.action == #selector(toggleWhiteBoard(_:)) {item.state=Settings.whiteBoard ? .on : .off}
        return true
    }
    @objc func openSettings(_ sender:NSMenuItem){
        guard ready else{return}
        if window.isMiniaturized {window.deminiaturize(nil)}
        view.evaluateJavaScript("prefs.open()")
    }
    func fatal(_ msg:String){
        let alert=NSAlert();alert.messageText=msg;alert.runModal();app.terminate(nil)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows:Bool)->Bool {window.makeKeyAndOrderFront(nil);return true}
    func windowShouldClose(_ sender:NSWindow)->Bool {
        app.terminate(nil)
        return false
    }
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply {
        guard ready else{return unsaved ? .terminateCancel : .terminateNow}
        guard !closing else{return .terminateLater}
        closing=true
        view.evaluateJavaScript("library.flush()"){value,error in
            self.closing=false
            let ok=error == nil && (value as? Bool)==true && !self.unsaved
            if !ok {NSSound.beep()}
            sender.reply(toApplicationShouldTerminate:ok)
        }
        return .terminateLater
    }
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void) {
        decisionHandler(action.request.url == Bundle.main.url(forResource:"index",withExtension:"html") ? .allow : .cancel)
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView) {
        ready=false
        if active != nil {complete(["error":"View reloaded. Check board before retrying."])}
        webView.reload()
    }
    func userContentController(_ userContentController:WKUserContentController,didReceive message:WKScriptMessage) {
        guard message.frameInfo.isMainFrame,let body=message.body as? Dict, let op=body["op"] as? String else{return}
        switch op {
        case "ready":
            do {
                let json=files.fileExists(atPath:document.path) ? try String(contentsOf:document,encoding:.utf8) : "null"
                view.callAsyncJavaScript("return surface.start(JSON.parse(json),connector)",arguments:["json":json,"connector":Bundle.main.bundleURL.appendingPathComponent("Contents/MacOS/chalkpath-mcp").path],in:nil,in:.page){ result in
                    if case .success = result { self.ready=true; self.window.makeFirstResponder(self.view) }
                    else { self.fatal("Unable to read the board. Your saved drawing is untouched.") }
                }
            } catch { fatal("Cannot read the saved board.") }
        case "settings":
            Settings.save(body)
            Settings.install(in:userContentController)
        case "copySetup":
            guard let command=body["text"] as? String,command.count<4096 else{return}
            NSPasteboard.general.clearContents()
            let success=NSPasteboard.general.setString(command,forType:.string)
            view.evaluateJavaScript("connection.copied(\(success))")
        case "reference":
            guard let raw=body["url"] as? String, raw.utf8.count<=2048,
                  let url=URL(string:raw), url.scheme=="https", let host=url.host, !host.isEmpty,
                  url.user==nil, url.password==nil, window.attachedSheet==nil else{return}
            let ask=NSAlert()
            ask.messageText="Open \(host) in your browser?"
            ask.informativeText=raw
            ask.addButton(withTitle:"Cancel")
            ask.addButton(withTitle:"Open Link")
            ask.beginSheetModal(for:window){answer in
                if answer == .alertSecondButtonReturn { NSWorkspace.shared.open(url) }
            }
        case "save":
            do {
                guard let data=(body["doc"] as? String)?.data(using:.utf8) else {return}
                try data.write(to:document,options:.atomic)
                unsaved=false
            } catch {unsaved=true}
            window.title=unsaved ? "Save failed · Retry Save before closing" : appTitle
            if let serial=body["serial"] as? Int {
                view.evaluateJavaScript("library.saved(\(serial),\(!unsaved))")
            }
        case "handoff":
            guard let html=body["html"] as? String,let data=html.data(using:.utf8) else{return}
            let dialog=NSSavePanel();dialog.allowedContentTypes=[.html];dialog.nameFieldStringValue="Design review.html"
            dialog.beginSheetModal(for:window){ answer in
                if answer == .OK,let path=dialog.url {
                    do {try data.write(to:path,options:.atomic)} catch {NSApp.presentError(error)}
                }
            }
        case "export":
            guard let b64=body["png"] as? String,let data=Data(base64Encoded:b64) else{return}
            let dialog=NSSavePanel();dialog.allowedContentTypes=[.png];dialog.nameFieldStringValue=((body["name"] as? String) ?? "Drawing")+".png"
            dialog.beginSheetModal(for:window){ answer in
                if answer == .OK,let path=dialog.url {
                    do {try data.write(to:path,options:.atomic)} catch {NSApp.presentError(error)}
                }
            }
        default:break
        }
    }
    func complete(_ reply:Dict) {
        guard let req=active else{return}
        defer {active=nil}
        // A local stdio client can time out while an animation finishes.
        guard files.fileExists(atPath:req.path) else {return}
        do {
            let data=try JSONSerialization.data(withJSONObject:reply)
            try data.write(to:outbox.appendingPathComponent(req.lastPathComponent),options:.atomic)
            do {try files.removeItem(at:req)}
            catch let e as CocoaError where e.code == .fileNoSuchFile {return}
        } catch {timer?.invalidate();window.title="Connection paused · mouse drawing available"}
    }
    func poll() {
        guard ready,!closing,active == nil,let paths=try? files.contentsOfDirectory(at:inbox,includingPropertiesForKeys:nil,options:.skipsHiddenFiles),
              let file=paths.filter({$0.pathExtension=="json"}).sorted(by:{$0.lastPathComponent<$1.lastPathComponent}).first else{return}
        active=file
        guard let data=try? Data(contentsOf:file),data.count<=2_000_000,let msg=(try? JSONSerialization.jsonObject(with:data)) as? Dict,
              let op=msg["op"] as? String, let expires=msg["expires"] as? Double, expires>=Date().timeIntervalSince1970 else { complete(["error":"Expired or invalid request"]);return }
        if op=="window" {
            let frame=window.frame
            complete(["x":frame.minX,"y":frame.minY,"width":frame.width,"height":frame.height,
                      "visible":window.isVisible,"onActiveSpace":window.isOnActiveSpace,"saved":!unsaved])
            return
        }
        #if CHALKPATH_TEST
        if op=="test" {
            let action=msg["action"] as? String
            if action=="page" || action=="choose" {pageHook(msg)}
            else if action=="reload" {webViewWebContentProcessDidTerminate(view)}
            else {complete(testHook(msg))}
            return
        }
        #endif
        if op=="look" {
            view.takeSnapshot(with:nil) { image,_ in
                guard let t=image?.tiffRepresentation,let png=NSBitmapImageRep(data:t)?.representation(using:.png,properties:[:]) else {self.complete(["error":"Snapshot failed"]);return}
                self.complete(["png":png.base64EncodedString()])
            }
            return
        }
        view.callAsyncJavaScript("return await surface.request(msg)",arguments:["msg":msg],in:nil,in:.page){ result in
            switch result {
            case .success(let response): self.complete(response as? Dict ?? ["error":"Missing response"])
            case .failure(_):self.complete(["error":"Check this board command and its coordinates."])
            }
        }
    }
}
#if CHALKPATH_TEST
// Test build only. Appearance and key events stay inside this process.
extension Studio {
    func pageHook(_ msg:Dict) {
        let source="""
        if(theme)prefs.set({theme,whiteBoard})
        if(close)for(const d of document.querySelectorAll('dialog[open]'))d.close()
        await new Promise(done=>setTimeout(done,150))
        const root=document.documentElement.dataset
        return {theme:root.theme,board:root.board,choice:prefs.get().theme,whiteBoard:prefs.get().whiteBoard,
         system:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light',
         settings:document.getElementById('settings').open,dialogs:document.querySelectorAll('dialog[open]').length,
         background:getComputedStyle(document.body).backgroundColor}
        """
        let arguments:Dict=["theme":msg["theme"] as? String ?? "","whiteBoard":msg["whiteBoard"] as? Bool ?? false,"close":msg["close"] as? Bool ?? false]
        view.callAsyncJavaScript(source,arguments:arguments,in:nil,in:.page){ result in
            if case .success(let value)=result {self.complete(value as? Dict ?? ["error":"No page state"])}
            else {self.complete(["error":"Page check failed"])}
        }
    }
    func testHook(_ msg:Dict)->Dict {
        switch msg["action"] as? String {
        case "appearance":
            let name=msg["value"] as? String
            app.appearance = name=="dark" ? NSAppearance(named:.darkAqua) : name=="light" ? NSAppearance(named:.aqua) : nil
        case "key":
            guard let key=msg["value"] as? String,let event=NSEvent.keyEvent(with:.keyDown,location:.zero,modifierFlags:.command,timestamp:ProcessInfo.processInfo.systemUptime,windowNumber:window.windowNumber,context:nil,characters:key,charactersIgnoringModifiers:key,isARepeat:false,keyCode:key=="," ? 43 : 0) else{return ["error":"No key"]}
            return ["handled":app.mainMenu?.performKeyEquivalent(with:event) ?? false]
        case "menu":
            guard let sub=app.mainMenu?.items.first?.submenu else{return ["error":"No menu"]}
            let index=sub.indexOfItem(withTitle:"Settings…")
            guard index>=0 else{return ["error":"No Settings item"]}
            sub.performActionForItem(at:index)
        case "view":
            guard let sub=app.mainMenu?.items.first(where:{$0.submenu?.title=="View"})?.submenu else{return ["error":"No View menu"]}
            if let title=msg["value"] as? String {
                let index=sub.indexOfItem(withTitle:title)
                guard index>=0 else{return ["error":"No View item"]}
                sub.performActionForItem(at:index)
            }
            sub.update()
            return ["checked":sub.items.filter{$0.state == .on}.map{$0.title}]
        case "quit":
            DispatchQueue.main.asyncAfter(deadline:.now()+0.5){app.terminate(nil)}
        case "state":break
        default:return ["error":"Unknown test action"]
        }
        var frame=""
        window.effectiveAppearance.performAsCurrentDrawingAppearance {
            let c=window.backgroundColor.usingColorSpace(.sRGB)!
            frame=String(format:"#%02x%02x%02x",Int(round(c.redComponent*255)),Int(round(c.greenComponent*255)),Int(round(c.blueComponent*255)))
        }
        return ["identifier":bundleID,"home":home.path,"pid":Int(getpid()),"window":window.windowNumber,"active":app.isActive,
                "appearance":window.effectiveAppearance.bestMatch(from:[.aqua,.darkAqua])?.rawValue ?? "","frame":frame,
                "theme":Settings.theme,"whiteBoard":Settings.whiteBoard]
    }
}
#endif
umask(0o077)
let studio=Studio()
app.setActivationPolicy(.regular)
app.delegate=studio
app.run()
