const { jsPDF } = require("jspdf/dist/jspdf.umd.min.js");
const { applyPlugin } = require("jspdf-autotable");

applyPlugin(jsPDF);

window.jspdf = { jsPDF };