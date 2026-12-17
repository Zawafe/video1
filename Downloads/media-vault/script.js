// ===============================
// Media Vault Script
// ===============================


// Elements

const fileInput = document.getElementById("file-input");
const dropArea = document.getElementById("drop-area");
const previewContainer = document.getElementById("preview-container");
const uploadBtn = document.getElementById("upload-btn");
const gallery = document.getElementById("gallery");
const searchInput = document.getElementById("search");
const filters = document.querySelectorAll(".filter");

const API_URL = "/api";

let selectedFiles = [];
let mediaFiles = [];

// ===============================
// Load existing files on page load
// ===============================
window.addEventListener("DOMContentLoaded", loadGallery);

async function loadGallery() {
  try {
    const res = await fetch(`${API_URL}/files`);
    const data = await res.json();
    mediaFiles = data.files || [];
    displayGallery();
  } catch (err) {
    console.error("Failed to load gallery:", err);
  }
}

// ===============================
// Upload Button
// ===============================
uploadBtn.addEventListener("click", async () => {
  if (selectedFiles.length === 0) {
    alert("Please select files first");
    return;
  }

  const formData = new FormData();
  selectedFiles.forEach(file => formData.append("files", file));

  try {
    uploadBtn.disabled = true;
    uploadBtn.textContent = "Uploading...";

    const res = await fetch(`${API_URL}/upload`, {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Upload failed");

    mediaFiles.push(...data.files); // use real Cloudinary URLs + ids from server
    displayGallery();

    selectedFiles = [];
    previewContainer.innerHTML = "";
    fileInput.value = "";
  } catch (err) {
    console.error(err);
    alert("Upload failed: " + err.message);
  } finally {
    uploadBtn.disabled = false;
    uploadBtn.textContent = "Upload Files";
  }
});
// Store selected files






// ===============================
// File Selection
// ===============================


fileInput.addEventListener("change", (e) => {

    selectedFiles = Array.from(e.target.files);

    showPreview();

});





// ===============================
// Drag & Drop
// ===============================


dropArea.addEventListener("dragover", (e) => {

    e.preventDefault();

    dropArea.style.borderColor = "#6366f1";

});



dropArea.addEventListener("dragleave", () => {

    dropArea.style.borderColor = "";

});




dropArea.addEventListener("drop", (e) => {


    e.preventDefault();


    selectedFiles = Array.from(e.dataTransfer.files)
        .filter(file =>
            file.type.startsWith("image/") ||
            file.type.startsWith("video/")
        );


    showPreview();


});







// ===============================
// Preview Files
// ===============================


function showPreview() {


    previewContainer.innerHTML = "";


    selectedFiles.forEach(file => {


        const preview = document.createElement("div");

        preview.classList.add("preview-item");



        const url = URL.createObjectURL(file);



        if (file.type.startsWith("image/")) {


            preview.innerHTML = `

                <img src="${url}">

            `;


        } else {


            preview.innerHTML = `

                <video controls>
                    <source src="${url}">
                </video>

            `;

        }



        previewContainer.appendChild(preview);


    });


}








// ===============================
// Upload Button
// ===============================


uploadBtn.addEventListener("click", () => {


    if (selectedFiles.length === 0) {

        alert("Please select files first");
        return;

    }


    selectedFiles.forEach(file => {


        const media = {

            id: Date.now(),

            name: file.name,

            type: file.type,

            url: URL.createObjectURL(file),

            date: new Date().toLocaleDateString()

        };


        mediaFiles.push(media);


    });



    displayGallery();



    // Clear selection

    selectedFiles = [];

    previewContainer.innerHTML = "";

    fileInput.value = "";



    alert("Files added temporarily");


});








// ===============================
// Display Gallery
// ===============================


function displayGallery(type = "all") {


    gallery.innerHTML = "";



    let filtered = mediaFiles;



    if (type !== "all") {


        filtered = mediaFiles.filter(file => {


            if (type === "image") {

                return file.type.startsWith("image/");

            }


            if (type === "video") {

                return file.type.startsWith("video/");

            }


        });


    }





    if (filtered.length === 0) {


        gallery.innerHTML = `

        <div class="empty-state">

            <span>🖼️</span>

            <p>No media found</p>

        </div>

        `;


        return;

    }







    filtered.forEach(file => {


        const card = document.createElement("div");


        card.className = "media-card";




        let media;



        if (file.type.startsWith("image/")) {


            media = `

            <img src="${file.url}">

            `;


        } else {


            media = `

            <video controls>

                <source src="${file.url}">

            </video>

            `;


        }






        card.innerHTML = `


            ${media}


            <div class="media-info">


                <h3>${file.name}</h3>


                <p>${file.date}</p>



                <button class="download">
                    Download
                </button>


                <button class="delete">
                    Delete
                </button>


            </div>


        `;





        // Download button

        card.querySelector(".download")
            .addEventListener("click", () => {


                const link = document.createElement("a");

                link.href = file.url;

                link.download = file.name;

                link.click();


            });






     

       // Delete button
    card.querySelector(".delete")
    .addEventListener("click", async () => {

        const confirmDelete = confirm(`Delete "${file.name}" permanently?`);
        if (!confirmDelete) return;

        try {
            const res = await fetch(
                `${API_URL}/files/${encodeURIComponent(file.id)}?resourceType=${encodeURIComponent(file.resourceType || "image")}`,
                { method: "DELETE" }
            );

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Delete failed");

            mediaFiles = mediaFiles.filter(item => item.id !== file.id);
            displayGallery(type);

        } catch (err) {
            console.error("Delete failed:", err);
            alert("Failed to delete file: " + err.message);
        }
    });





        gallery.appendChild(card);


    });



}









// ===============================
// Search
// ===============================


searchInput.addEventListener("input", () => {


    const value =
        searchInput.value.toLowerCase();



    const results =
        mediaFiles.filter(file =>

            file.name
                .toLowerCase()
                .includes(value)

        );



    gallery.innerHTML = "";



    results.forEach(file => {


        mediaFiles = [...mediaFiles];

    });



    displayGallery();


});







// ===============================
// Filters
// ===============================


filters.forEach(button => {


    button.addEventListener("click", () => {


        filters.forEach(btn =>
            btn.classList.remove("active")
        );


        button.classList.add("active");



        const value =
            button.textContent.toLowerCase();



        if (value === "images") {

            displayGallery("image");

        }
        else if (value === "videos") {

            displayGallery("video");

        }
        else {

            displayGallery("all");

        }



    });


});
