// كلمة السر الخاصة بلوحة التحكم (يمكنك تغييرها من هنا في أي وقت)
const ADMIN_PASS = "rewaya2026";
const SESSION_KEY = "rewaya_admin_logged_in";
const DATA_PATH = "data/site-data.json";

let siteData = null;

const $ = (id) => document.getElementById(id);

function showMsg(id, text, type = "info") {
  const el = $(id);
  el.textContent = text;
  el.className = "msg " + type;
  el.classList.remove("hidden");
}

function hideMsg(id) {
  $(id).classList.add("hidden");
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Compress uploaded image client-side into lightweight JPEG data URL (max 600px, q=0.78)
function compressImage(file, maxDim = 600, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("تعذر قراءة الصورة"));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("تعذر تحميل الملف"));
    reader.readAsDataURL(file);
  });
}

async function loadSiteData() {
  try {
    const res = await fetch(`${DATA_PATH}?v=${Date.now()}`);
    if (res.ok) {
      siteData = await res.json();
    }
  } catch (_) {}

  if (!siteData) {
    siteData = {
      whatsapp: "201133509264",
      displayPhone: "01133509264",
      promo: {
        enabled: true,
        christmasTheme: true,
        badge: "🎅 عرض الكريسماس ورأس السنة 🎄",
        title: "هدايا الكريسماس وبابا نويل بشكل مختلف!",
        subtitle: "اطبع صورتك أو اسم أحبائك بتصميمات بابا نويل وشجرة الكريسماس على المج السحري، المخدات، والإطارات بخصم خاص لفترة محدودة 🎁",
        discountText: "خصم حتى 25% + تغليف هدايا كريسماس مجاناً 🎁",
        ctaText: "اطلب عرض الكريسماس على واتساب 🎅",
        whatsappMessage: "مرحباً رواية، عايز أستفسر عن عرض الكريسماس وبابا نويل 🎅🎄",
      },
      products: [],
    };
  }

  populateUI();
}

function populateUI() {
  const p = siteData.promo || {};
  $("promo-enabled").checked = p.enabled !== false;
  $("promo-xmas").checked = p.christmasTheme !== false;
  $("promo-badge").value = p.badge || "";
  $("promo-title").value = p.title || "";
  $("promo-sub").value = p.subtitle || "";
  $("promo-discount").value = p.discountText || "";
  $("promo-cta").value = p.ctaText || "";
  $("promo-wa-msg").value = p.whatsappMessage || "";

  $("wa-num").value = siteData.whatsapp || "201133509264";
  $("wa-display").value = siteData.displayPhone || "01133509264";

  renderProductsList();
}

function collectPromoAndWa() {
  siteData.promo = {
    enabled: $("promo-enabled").checked,
    christmasTheme: $("promo-xmas").checked,
    badge: $("promo-badge").value.trim(),
    title: $("promo-title").value.trim(),
    subtitle: $("promo-sub").value.trim(),
    discountText: $("promo-discount").value.trim(),
    ctaText: $("promo-cta").value.trim(),
    whatsappMessage: $("promo-wa-msg").value.trim(),
  };
  siteData.whatsapp = $("wa-num").value.replace(/\D/g, "") || "201133509264";
  siteData.displayPhone = $("wa-display").value.trim() || "01133509264";
}

function renderProductsList() {
  const list = $("products-list");
  const products = siteData.products || [];
  $("prod-count").textContent = products.length;

  if (!products.length) {
    list.innerHTML = `<p style="color:#aaa;text-align:center;padding:20px">لا توجد منتجات بعد — أضف أول منتج من الأعلى.</p>`;
    return;
  }

  list.innerHTML = products
    .map(
      (p, idx) => `<div class="pitem${p.featured ? " feat" : ""}">
        <img src="${escapeHtml(p.image)}" alt="">
        <div class="pinfo">
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.description)}</p>
          <div class="pmeta">
            ${p.tag ? `<span class="pill">${escapeHtml(p.tag)}</span>` : ""}
            ${p.price ? `<span class="pill">${escapeHtml(p.price)}</span>` : ""}
            ${p.featured ? `<span class="pill" style="background:#5a1414;color:#fff">🎅 عرض مميز</span>` : ""}
          </div>
        </div>
        <div class="pbtns">
          <button class="btn btn-dark btn-sm" onclick="moveProduct(${idx}, -1)" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button class="btn btn-dark btn-sm" onclick="moveProduct(${idx}, 1)" ${idx === products.length - 1 ? "disabled" : ""}>↓</button>
          <button class="btn btn-sm" onclick="editProduct(${idx})">تعديل ✏️</button>
          <button class="btn btn-red btn-sm" onclick="deleteProduct(${idx})">حذف 🗑️</button>
        </div>
      </div>`
    )
    .join("");
}

function resetProductForm() {
  $("edit-index").value = "-1";
  $("form-heading").textContent = "➕ إضافة منتج جديد";
  $("save-prod-btn").textContent = "إضافة المنتج للقائمة ➕";
  $("cancel-edit-btn").classList.add("hidden");
  $("p-title").value = "";
  $("p-tag").value = "";
  $("p-desc").value = "";
  $("p-price").value = "";
  $("p-old-price").value = "";
  $("p-image").value = "";
  $("p-image-back").value = "";
  $("p-file").value = "";
  $("p-file-back").value = "";
  $("p-featured").checked = false;
  $("p-preview").classList.add("hidden");
  $("p-preview-back").classList.add("hidden");
}

window.editProduct = (idx) => {
  const p = siteData.products[idx];
  if (!p) return;
  $("edit-index").value = String(idx);
  $("form-heading").textContent = "✏️ تعديل المنتج: " + p.title;
  $("save-prod-btn").textContent = "حفظ التعديل ✓";
  $("cancel-edit-btn").classList.remove("hidden");
  $("p-title").value = p.title || "";
  $("p-tag").value = p.tag || "";
  $("p-desc").value = p.description || "";
  $("p-price").value = p.price || "";
  $("p-old-price").value = p.oldPrice || "";
  $("p-image").value = p.image || "";
  $("p-image-back").value = p.imageBack || "";
  $("p-featured").checked = !!p.featured;
  if (p.image) {
    $("p-preview").src = p.image;
    $("p-preview").classList.remove("hidden");
  }
  if (p.imageBack) {
    $("p-preview-back").src = p.imageBack;
    $("p-preview-back").classList.remove("hidden");
  }
  $("form-heading").scrollIntoView({ behavior: "smooth" });
};

window.deleteProduct = (idx) => {
  const p = siteData.products[idx];
  if (!p || !confirm(`متأكد إنك عايز تحذف "${p.title}"؟`)) return;
  siteData.products.splice(idx, 1);
  renderProductsList();
  showMsg("app-msg", "تم حذف المنتج — اضغط «حفظ وتحميل التحديث 📥» فوق عشان تنزل ملف التحديث.", "info");
};

window.moveProduct = (idx, dir) => {
  const target = idx + dir;
  if (target < 0 || target >= siteData.products.length) return;
  const arr = siteData.products;
  [arr[idx], arr[target]] = [arr[target], arr[idx]];
  renderProductsList();
};

async function handleImagePick(fileInput, pathInput, previewImg) {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;
  try {
    const dataUrl = await compressImage(file);
    pathInput.value = dataUrl;
    previewImg.src = dataUrl;
    previewImg.classList.remove("hidden");
  } catch (e) {
    showMsg("app-msg", "حدث خطأ أثناء تجهيز الصورة: " + e.message, "err");
  }
}

$("p-file").addEventListener("change", () => handleImagePick($("p-file"), $("p-image"), $("p-preview")));
$("p-file-back").addEventListener("change", () => handleImagePick($("p-file-back"), $("p-image-back"), $("p-preview-back")));
$("cancel-edit-btn").addEventListener("click", resetProductForm);

$("save-prod-btn").addEventListener("click", () => {
  const title = $("p-title").value.trim();
  const description = $("p-desc").value.trim();
  const image = $("p-image").value.trim();

  if (!title || !description || !image) {
    showMsg("app-msg", "من فضلك املأ اسم المنتج، الوصف، واختر صورة للمنتج.", "err");
    return;
  }

  const item = {
    id: "p-" + Date.now(),
    title,
    description,
    tag: $("p-tag").value.trim(),
    price: $("p-price").value.trim(),
    oldPrice: $("p-old-price").value.trim(),
    image,
    imageBack: $("p-image-back").value.trim(),
    featured: $("p-featured").checked,
  };

  const editIdx = parseInt($("edit-index").value, 10);
  if (editIdx >= 0 && siteData.products[editIdx]) {
    item.id = siteData.products[editIdx].id || item.id;
    siteData.products[editIdx] = item;
  } else {
    siteData.products.unshift(item);
  }

  renderProductsList();
  resetProductForm();
  showMsg("app-msg", "تمت الإضافة في القائمة! اضغط «حفظ وتحميل التحديث 📥» فوق لنشر التعديلات.", "info");
});

// Download updated site-data.json
$("download-btn").addEventListener("click", () => {
  collectPromoAndWa();
  const jsonStr = JSON.stringify(siteData, null, 2) + "\n";
  const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "site-data.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  showMsg(
    "app-msg",
    "تم تحميل ملف site-data.json بنجاح! 🎉 ارفعه دلوقتي جوه فولدر data على GitHub (من الرابط فوق) والموقع هيتحدث عند كل الناس خلال دقيقة.",
    "ok"
  );
});

// Simple Password Login
function openDashboard() {
  $("login-view").classList.add("hidden");
  $("app-view").classList.remove("hidden");
  loadSiteData();
}

$("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  hideMsg("login-msg");
  const pass = $("admin-pass").value.trim();
  if (pass === ADMIN_PASS) {
    sessionStorage.setItem(SESSION_KEY, "1");
    openDashboard();
  } else {
    showMsg("login-msg", "كلمة السر غير صحيحة ❌", "err");
  }
});

$("logout-btn").addEventListener("click", () => {
  sessionStorage.removeItem(SESSION_KEY);
  $("admin-pass").value = "";
  $("app-view").classList.add("hidden");
  $("login-view").classList.remove("hidden");
});

if (sessionStorage.getItem(SESSION_KEY) === "1") {
  openDashboard();
}
