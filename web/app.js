const compSelect = document.getElementById("comp-select");
const crfSelect = document.getElementById("crf-select");
const outInput = document.getElementById("out-input");
const renderCmd = document.getElementById("render-cmd");

function updateCommand() {
  const comp = compSelect.value;
  const crf = crfSelect.value;
  const out = outInput.value.trim() || "out/video_final.mp4";
  const needsGl = comp.includes("Keynote") ? " --gl=angle" : "";
  renderCmd.textContent = `npx remotion render src/index.ts ${comp} ${out} --codec=h264 --crf=${crf}${needsGl} --concurrency=6`;
}

compSelect.addEventListener("change", () => {
  const slug = compSelect.value
    .replace(/([A-Z])/g, "_$1")
    .toLowerCase()
    .replace(/^_/, "");
  outInput.value = `out/${slug}.mp4`;
  updateCommand();
});
crfSelect.addEventListener("change", updateCommand);
outInput.addEventListener("input", updateCommand);
updateCommand();

document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const targetId = btn.getAttribute("data-copy");
    const el = document.getElementById(targetId);
    if (!el) return;
    await navigator.clipboard.writeText(el.textContent.trim());
    const original = btn.textContent;
    btn.textContent = "Copiado ✓";
    setTimeout(() => {
      btn.textContent = original;
    }, 1600);
  });
});

// Subtle 3D tilt following cursor on glass cards
document.querySelectorAll(".tilt-card").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `perspective(900px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg) translateY(-4px)`;
  });
  card.addEventListener("mouseleave", () => {
    card.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)";
  });
});
