const repositoryTreeUrl =
    "https://api.github.com/repos/Makrelen4Ever/Website/git/trees/main?recursive=1";
const rawImageBaseUrl =
    "https://raw.githubusercontent.com/Makrelen4Ever/Website/main/";
const supportedImageExtensions = new Set([".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"]);
const preferredCategoryOrder = ["Brutalism", "Surrealism", "Inktober_2026"];

function encodeAssetPath(path) {
    return path.split("/").map(encodeURIComponent).join("/");
}

function getImageExtension(path) {
    const fileName = path.split("/").pop();
    const extensionStart = fileName.lastIndexOf(".");
    return extensionStart < 0 ? "" : fileName.slice(extensionStart).toLowerCase();
}

function getImageAlt(path) {
    const fileName = path.split("/").pop();
    return fileName.slice(0, fileName.lastIndexOf(".")).replace(/_/g, " ");
}

function formatCategoryName(name) {
    return name.replace(/_/g, " ");
}

function getCategoryId(name) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function sortCategories(first, second) {
    const firstPriority = preferredCategoryOrder.indexOf(first.name);
    const secondPriority = preferredCategoryOrder.indexOf(second.name);

    if (firstPriority !== -1 || secondPriority !== -1) {
        if (firstPriority === -1) return 1;
        if (secondPriority === -1) return -1;
        return firstPriority - secondPriority;
    }

    return first.name.localeCompare(second.name);
}

function createArtworkSection(category) {
    const section = document.createElement("section");
    const anchor = document.createElement("div");
    const title = document.createElement("h1");
    const gallery = document.createElement("div");
    const spacing_end = document.createElement("hr");

    anchor.id = getCategoryId(category.name);
    title.className = "title";
    title.textContent = formatCategoryName(category.name);
    gallery.className = "art_container";

    category.images.forEach((imagePath) => {
        const container = document.createElement("div");
        const image = document.createElement("img");
        const imageUrl = `${rawImageBaseUrl}${encodeAssetPath(imagePath)}`;

        container.className = "image_container";
        image.src = imageUrl;
        image.alt = getImageAlt(imagePath);
        image.loading = "lazy";
        image.decoding = "async";
        image.className = "gallery_image"
        image.addEventListener("click", () => {
            const lightbox = document.querySelector(".image_lightbox");
            const lightboxImage = lightbox.querySelector(".lightbox_image");
            lightboxImage.src = imageUrl;
            lightboxImage.alt = image.alt || "Expanded artwork";
            lightbox.showModal();
        });

        container.append(image);
        gallery.append(container);
    });

    section.append(anchor, title, gallery, spacing_end);
    return section;
}

function createCategoryLink(category) {
    const link = document.createElement("a");
    const title = document.createElement("h1");

    link.href = `#${getCategoryId(category.name)}`;
    title.className = "ref_link";
    title.textContent = formatCategoryName(category.name);
    link.append(title);
    return link;
}

async function loadArtworkGallery() {
    const sections = document.querySelector("#artwork-sections");
    const sideBar = document.querySelector("#side-bar");
    const status = document.querySelector("#gallery-status");

    try {
        const response = await fetch(repositoryTreeUrl, {
            headers: { Accept: "application/vnd.github+json" },
        });
        if (!response.ok) {
            throw new Error(`GitHub returned ${response.status} while loading the artwork list.`);
        }

        const tree = await response.json();
        if (tree.truncated) {
            throw new Error("GitHub truncated the repository file list.");
        }

        const categories = new Map();
        tree.tree.forEach((entry) => {
            if (entry.type !== "blob" || !entry.path.startsWith("Artworks/")) {
                return;
            }
            if (!supportedImageExtensions.has(getImageExtension(entry.path))) {
                return;
            }

            const relativePath = entry.path.slice("Artworks/".length);
            const separatorIndex = relativePath.indexOf("/");
            const categoryName = separatorIndex === -1
                ? "Artworks"
                : relativePath.slice(0, separatorIndex);
            const category = categories.get(categoryName) || { name: categoryName, images: [] };
            category.images.push(entry.path);
            categories.set(categoryName, category);
        });

        const sortedCategories = [...categories.values()].sort(sortCategories);
        sortedCategories.forEach((category) => {
            category.images.sort((first, second) => first.localeCompare(second));
            sections.append(createArtworkSection(category));
            const firstExternalLink = sideBar.querySelector('a[href^="https://"]');
            sideBar.insertBefore(createCategoryLink(category), firstExternalLink);
        });

        if (sortedCategories.length === 0) {
            throw new Error("No supported images were found in the repository's Artworks folder.");
        }

        status.remove();
    } catch (error) {
        console.error("Unable to load the artwork gallery.", error);
        status.textContent = "The artwork gallery could not be loaded. Please try again later.";
        status.setAttribute("role", "alert");
    }
}

loadArtworkGallery();
