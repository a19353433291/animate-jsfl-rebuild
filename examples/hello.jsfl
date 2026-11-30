// Minimal runnable demo for animate-jsfl-rebuild.
// Creates a 550x400 / 12fps document, draws a red box, converts it to a symbol,
// tweens it across the stage, adds stop() and saves hello.fla beside this script.
var SU = String(fl.scriptURI || "");
var DIR_URI = SU.substring(0, SU.lastIndexOf("/")).replace("|", ":");
FLfile.write(DIR_URI + "/hello.log", "START\n");
function L(s) { FLfile.write(DIR_URI + "/hello.log", s + "\n", true); }

var doc = fl.createDocument("timeline");
doc = fl.getDocumentDOM();
doc.width = 550; doc.height = 400; doc.frameRate = 12; doc.backgroundColor = "#CC6600";
var tl = doc.getTimeline();
tl.layers[0].name = "box";

doc.selectNone();
doc.setFillColor("#cc0000");
doc.addNewRectangle({ left: 40, top: 40, right: 160, bottom: 160 }, 0);
doc.selectAll();
doc.convertToSymbol("movie clip", "Box", "top left");
var el = doc.selection[0];
el.matrix = { a: 1, b: 0, c: 0, d: 1, tx: 40, ty: 40 };

tl.setSelectedLayers(0, true);
tl.setSelectedFrames(23, 23, true);
tl.insertKeyframe(23);
doc.selectNone();
doc.selectAll();
var e2 = doc.selection[0];
e2.matrix = { a: 1, b: 0, c: 0, d: 1, tx: 350, ty: 200 };
tl.layers[0].frames[0].tweenType = "motion";
L("box tween ok");

var ci = tl.addNewLayer("code", "normal", true);
tl.setSelectedLayers(ci, true);
tl.setSelectedFrames(47, 47, true);
tl.insertBlankKeyframe(47);
tl.layers[ci].frames[47].actionScript = "stop();";
L("stop@47 ok");

fl.saveDocument(doc, DIR_URI + "/hello.fla");
L("saved");
fl.quit();