// Self-contained capability probe for Adobe Animate 2024 JSFL.
// Writes <script-dir>/jsfl_probe.log, saves probe.fla beside the script, then quits.
// Dependency-free: no external assets; uses drawings and built-in symbols only.
var SU = String(fl.scriptURI || "");
var DIR_URI = SU.substring(0, SU.lastIndexOf("/")).replace("|", ":");
var LOG = DIR_URI + "/jsfl_probe.log";
FLfile.write(LOG, "PROBE START " + (new Date()).toString() + "\n");
function L(s) { FLfile.write(LOG, s + "\n", true); }
function T(name, fn) {
    try { var r = fn(); L("OK   " + name + " => " + String(r)); }
    catch (e) { L("ERR  " + name + " : " + String(e)); }
}

var doc = fl.createDocument("timeline");
doc = fl.getDocumentDOM();
L("fl.version=" + fl.version);
L("actionsPanel=" + (doc.actionsPanel ? "yes" : "null"));
L("exitEditMode=" + typeof (doc.exitEditMode) + " addFilter=" + typeof (doc.addFilter));

T("stage", function () {
    doc.width = 550; doc.height = 400; doc.frameRate = 12; doc.backgroundColor = "#CC6600";
    return doc.width + "x" + doc.height + " fps=" + doc.frameRate;
});

var tl = doc.getTimeline();
T("add folder", function () { var i = tl.addNewLayer("F", "folder", true); return i + "/" + tl.layers[i].layerType; });
T("child into folder", function () {
    var fi = -1; for (var k = 0; k < tl.layers.length; k++) if (tl.layers[k].name == "F") fi = k;
    tl.setSelectedLayers(fi, true);
    var ci = tl.addNewLayer("C", "normal", false);
    tl.layers[ci].parentLayer = tl.layers[fi];
    return "C@" + ci + " parent=" + (tl.layers[ci].parentLayer ? tl.layers[ci].parentLayer.name : "null");
});
T("mask before content", function () {
    tl.setSelectedLayers(0, true);
    var mi = tl.addNewLayer("M", "normal", true);
    tl.setSelectedLayers(mi, true);
    tl.layers[mi].layerType = "mask";
    return "type=" + tl.layers[mi].layerType;
});

T("frame semantics", function () {
    var i = 0;
    tl.setSelectedLayers(i, true); tl.setSelectedFrames(10, 10, true);
    tl.insertBlankKeyframe(10);
    tl.setSelectedFrames(20, 20, true);
    tl.insertKeyframe(20);
    var fr = tl.layers[i].frames, out = [];
    for (var q = 0; q < fr.length; q++) if (fr[q].startFrame === q) out.push(q + "+" + fr[q].duration);
    return "keys=" + out.join(",");
});

T("draw + symbol + matrix", function () {
    tl.setSelectedLayers(0, true); tl.setSelectedFrames(0, 0, true);
    doc.selectNone();
    doc.addNewRectangle({ left: 20, top: 20, right: 220, bottom: 220 }, 0);
    doc.selectAll(); doc.setFillColor("#cc0000");
    var el = doc.selection[0];
    doc.convertToSymbol("movie clip", "mcProbe", "top left");
    var e2 = doc.selection[0];
    e2.matrix = { a: 0.5, b: 0, c: 0, d: 0.5, tx: 300, ty: 100 };
    var m = e2.matrix;
    return e2.elementType + " a=" + m.a + " tx=" + m.tx;
});

T("text static + breakApart", function () {
    doc.selectNone();
    doc.addNewText({ left: 0, top: 0, right: 300, bottom: 200 });
    var el = doc.selection[0];
    el.textType = "static";
    el.font = "\u8ff7\u4f60\u7e41\u6b27\u884c";
    el.size = 80;
    el.setTextString("\u4e66");
    doc.breakApart();
    return "elementType=" + doc.selection[0].elementType;
});

T("save probe.fla", function () { return fl.saveDocument(doc, DIR_URI + "/probe.fla"); });
L("PROBE END");
fl.quit();