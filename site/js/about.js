/* =========================================================
   Green KSA - About Us slideshow
   Based on the W3Schools slideshow idea: one slide is shown at a time,
   with next/previous arrows and dots. Also works with the arrow keys.
   ========================================================= */

var slideIndex = 1;
var slides = document.querySelectorAll(".slide");
var dots = document.querySelectorAll(".dot");

function showSlide(n) {
    if (n > slides.length) slideIndex = 1;
    else if (n < 1) slideIndex = slides.length;
    else slideIndex = n;

    slides.forEach(function (slide, i) {
        var active = i === slideIndex - 1;
        slide.classList.toggle("active", active);
        slide.hidden = !active;
    });
    dots.forEach(function (dot, i) {
        if (i === slideIndex - 1) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
    });
}

function plusSlides(step) { showSlide(slideIndex + step); }

document.getElementById("prevSlide").addEventListener("click", function () { plusSlides(-1); });
document.getElementById("nextSlide").addEventListener("click", function () { plusSlides(1); });
dots.forEach(function (dot) {
    dot.addEventListener("click", function () { showSlide(Number(dot.getAttribute("data-slide"))); });
});
document.querySelector(".slideshow").addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight") plusSlides(1);
    if (event.key === "ArrowLeft") plusSlides(-1);
});

showSlide(slideIndex);
