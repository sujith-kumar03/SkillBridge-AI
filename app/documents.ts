import {totalMatch} from "./total-match";
import {analyzeText, projectMatch, pdfLines} from "./projects";

export async function parseResume(file: File) {
  let raw = "",
    bytes = new Uint8Array(await file.arrayBuffer());
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("./readers/pdf.min.js");
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";
    const job = pdf.getDocument({ data: bytes, isEvalSupported: false });
    job.onPassword = () => job.destroy();
    try {
      const doc = await job.promise;
      if (doc.numPages > 20) throw Error("Use a PDF of at most 20 pages.");
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        raw += "\n" + pdfLines((await page.getTextContent()).items);
      }
    } catch {
      throw Error("Use an unlocked, text-based PDF with up to 20 pages.");
    } finally {
      await job.destroy();
    }
  } else if (/\.docx$/i.test(file.name)) {
    const { unzipSync } = await import("./readers/zip.js");
    let size = 0;
    const entries = unzipSync(bytes, {
      filter: (entry: any) => {
        size += entry.originalSize;
        if (size > 25000000) throw Error("Document too large.");
        return /^word\/(document|header\d+|footer\d+)\.xml$/.test(entry.name);
      },
    });
    for (const item of Object.values(entries) as Uint8Array[]) {
      const doc = new DOMParser().parseFromString(
        new TextDecoder().decode(item),
        "application/xml",
      );
      raw +=
        "\n" +
        Array.from(doc.getElementsByTagNameNS("*", "p"))
          .map((p) => p.textContent)
          .join("\n");
    }
  } else throw Error("Choose a PDF or DOCX file.");
  if (!raw.trim())
    throw Error("No readable text. Scanned pages need OCR first.");
  if (raw.length > 150000) throw Error("Resume is too long.");
  return analyzeText(raw);
}
export async function exportReport(plan: any) {
  const { PDFDocument, StandardFonts, rgb } = await import("./readers/report.js");
  const doc = await PDFDocument.create(),
    font = await doc.embedFont(StandardFonts.Helvetica),
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page: any,
    y = 0;
  function next() {
    page = doc.addPage([595, 842]);
    page.drawRectangle({
      x: 0,
      y: 770,
      width: 595,
      height: 72,
      color: rgb(0.03, 0.15, 0.16),
    });
    page.drawText("SkillBridge AI   /   Career plan", {
      font: bold,
      size: 19,
      x: 42,
      y: 798,
      color: rgb(1, 1, 1),
    });
    y = 738;
  }
  function line(value: string, heading = false) {
    const f = heading ? bold : font,
      size = heading ? 14 : 11;
    let row = "";
    function draw() {
      if (y < 55) next();
      page.drawText(row, {
        font: f,
        x: 42,
        y,
        size,
        color: heading ? rgb(0, 0.39, 0.34) : rgb(0.1, 0.2, 0.2),
      });
      y -= size + 6;
      row = "";
    }
    for (const word of value.replace(/[^ -~]/g, " ").split(" ")) {
      if (f.widthOfTextAtSize(row + word, size) > 505) draw();
      row += word + " ";
    }
    draw();
    y -= 5;
  }
  line(plan.role + " | " + plan.score + "% skill coverage", true);
  line("This score measures listed requirements and does not predict hiring.");
  if(plan.testResult){
    const t=plan.testResult;
    line("Test-based skill match: "+t.score+"% ("+t.correct+"/15)",true);
    line(t.date+" | "+(t.focus || "Balanced role test")+" | Easy "+t.levels[0]+"/5 | Medium "+t.levels[1]+"/5 | Hard "+t.levels[2]+"/5");
    line("Total Skill Match: "+totalMatch(plan.score,t.score)+"% (50% resume + 50% test)",true);
  }
  for (const [name, items] of [
    ["Reviewed skills", plan.skills],
    ["Matched", plan.matched],
    ["Not Detected", plan.missing],
  ])
    line(name + ": " + (items.join(", ") || "None"));
  if (plan.projects?.length) {
    const requirements = [...plan.matched, ...plan.missing];
    const match = projectMatch(plan.projects, requirements, plan.skills);
    line("Project skill match: "+match.score+"% ("+match.matched.length+" of "+requirements.length+")",true);
    for (const item of match.items) {
      line(item.title+" - "+item.score+"% | "+(item.matched.join(", ") || "No matching role skills"));
    }
    line("Each required skill counts once across projects. Project matches are included in resume coverage.");
  }
  line("Suggested portfolio project", true);
  line(plan.project);
  line(
    plan.level +
      " | " +
      plan.hours +
      " hours per day | " +
      plan.weeks +
      " weeks",
    true,
  );
  plan.tasks.forEach((t: any, i: number) =>
    line(
      "Week " +
        t.week +
        " | " +
        (plan.done.includes(i) ? "Done" : "Pending") +
        " | " +
        t.title +
        " (" +
        t.hours +
        " h) - " +
        t.action,
    ),
  );
  line("Next steps", true);
  line("Publish your work with results, trade-offs and a short walkthrough.");
  plan.tips.forEach((t: any) => line(t.reason));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([await doc.save()], { type: "application/pdf" }),
  );
  link.download = "SkillBridge-" + plan.id + ".pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
