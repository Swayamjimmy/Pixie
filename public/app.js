const uploadZone = document.getElementById("uploadZone");
const fileInput = document.getElementById("fileInput");
const gallery = document.getElementById("gallery");

uploadZone.addEventListener("click", () => fileInput.click());

uploadZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  uploadZone.classList.add("dragover");
});

uploadZone.addEventListener("dragleave", () => {
  uploadZone.classList.remove("dragover");
});

uploadZone.addEventListener("drop", (e) => {
  e.preventDefault();
  uploadZone.classList.remove("dragover");
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    uploadFile(files[0]);
  }
});

fileInput.addEventListener("change", () => {
  if (fileInput.files.length > 0) {
    uploadFile(fileInput.files[0]);
    fileInput.value = "";
  }
});

async function uploadFile(file) {
  const formData = new FormData();
  formData.append("image", file);

  uploadZone.querySelector("p").textContent = "Uploading...";

  try {
    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Upload failed");
    }
    uploadZone.querySelector("p").textContent =
      "Queued for processing! Drag and drop more images, or click to select";
    loadImages();
  } catch (err) {
    uploadZone.querySelector("p").textContent = "Upload failed: " + err.message;
    setTimeout(() => {
      uploadZone.querySelector("p").textContent =
        "Drag and drop images here, or click to select";
    }, 3000);
  }
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}



function renderImages(images) {
  gallery.innerHTML = images
    .map((img) => {
      let details = `<span class="status ${img.status}">${img.status}</span>`;
      details += `<p class="meta">Original: ${formatSize(img.size)}</p>`;

      if (img.tags && img.tags.length > 0) {
        details += `<div class="tags">${img.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div>`;
      }

      if (img.status === "COMPLETED" && img.processedSize) {
        const saved = Math.round((1 - img.processedSize / img.size) * 100);
        details += `<p class="meta">Compressed: ${formatSize(img.processedSize)} <span class="savings">(${saved}% smaller)</span></p>`;
        details += `<a class="download-btn" href="/api/images/${img.id}/download">Download WebP</a>`;
      }

      return `
        <div class="card">
          <img src="/uploads/${img.fileName}" alt="${img.originalName}">
          <h3>${img.originalName}</h3>
          ${details}
        </div>
      `;
    })
    .join("");
}

async function loadImages() {
  try {
    const response = await fetch("/api/images");
    const images = await response.json();
    renderImages(images);
  } catch (err) {
    console.error("Failed to load images:", err);
  }
}

loadImages();
setInterval(loadImages, 3000);