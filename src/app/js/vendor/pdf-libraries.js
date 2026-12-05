const { jsPDF } = require("jspdf");
const { applyPlugin } = require("jspdf-autotable");

applyPlugin(jsPDF);

window.jspdf = { jsPDF };