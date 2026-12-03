const lightbox = document.querySelector(".image_lightbox");
const lightboxImage = lightbox.querySelector(".lightbox_image");

document.querySelectorAll(".image_container img").forEach((image) => {
    image.addEventListener("click", () => {
        lightboxImage.src = image.src;
        lightboxImage.alt = image.alt || "Expanded artwork";
        lightbox.showModal();
    });
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox.open) {
        lightbox.close();
    }
});

lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
        lightbox.close();
    }
});