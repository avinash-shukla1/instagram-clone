const input = document.querySelector('input[type="file"]');
const preview = document.querySelector("#preview");
let url;
input?.addEventListener("change", () => {
  if (url) URL.revokeObjectURL(url);
  const file = input.files[0];
  preview.hidden = true;
  input.setCustomValidity("");
  if (!file) return;
  if (file.size > 5242880) {
    input.setCustomValidity("Choose an image under 5 MB.");
    input.reportValidity();
    return;
  }
  url = URL.createObjectURL(file);
  preview.src = url;
  preview.hidden = false;
});
