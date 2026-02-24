// --- 配置区域 ---
// ⚠️ 在下方单引号之间粘贴你的 Unsplash Access Key
const UNSPLASH_ACCESS_KEY = 'qjvV1nwulmUdOjaFs0NPHd1OPBEv2tPcVmn2XRhXIXw'; 

// --- 配置结束 ---

const state = {
    layout: 'grid',
    category: 'random',
    language: 'zh-CN', // 'zh-CN' or 'en-US'
    page: 1,
    favorites: JSON.parse(localStorage.getItem('lumina_favs')) || []
};

// ✅ 改进后的检查逻辑：只要不是默认提示文本，就不弹窗
const isDefaultKey = UNSPLASH_ACCESS_KEY.trim() === 'qjvV1nwulmUdOjaFs0NPHd1OPBEv2tPcVmn2XRhXIXw' || UNSPLASH_ACCESS_KEY.trim() === '';
if (isDefaultKey) {
    document.getElementById('api-alert').classList.remove('hidden');
    console.warn("API Key 未配置或为空");
}

// 翻译字典
const translations = {
    'zh-CN': {
        title: "流光 · Lumina",
        loading: "正在寻找精美的照片...",
        fav_title: "我的收藏",
        rand_title: "为你推荐",
        fav_empty: "还没有收藏任何照片，快去添加吧！",
        save: "收藏",
        unsaved: "取消收藏",
        view_unsplash: "在 Unsplash 查看"
    },
    'en-US': {
        title: "Lumina Gallery",
        loading: "Finding amazing photos...",
        fav_title: "Favorites",
        rand_title: "For You",
        fav_empty: "No favorites yet. Click the heart to save some!",
        save: "Like",
        unsaved: "Unlike",
        view_unsplash: "View on Unsplash"
    }
};

// 翻译字典
// 补充完整翻译对象
if (typeof translations === 'undefined') {
    var translations = {
        'zh-CN': {
            loading: "正在加载...",
            fav_empty: "暂无收藏",
            rand_title: "推荐",
            save: "收藏",
            unsaved: "取消",
            view_unsplash: "查看原图"
        },
        'en-US': {
            loading: "Loading...",
            fav_empty: "No favorites",
            rand_title: "Recommended",
            save: "Save",
            unsaved: "Unsave",
            view_unsplash: "View Original"
        }
    };
}

document.addEventListener('DOMContentLoaded', () => {
    updateLanguage();
    fetchImages();
    setupEventListeners();
});

function setupEventListeners() {
    document.querySelectorAll('.layout-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.layout-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            state.layout = e.currentTarget.dataset.layout;
            applyLayout();
        });
    });

    document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            state.category = e.currentTarget.dataset.cat;
            state.page = 1;
            document.getElementById('gallery-container').innerHTML = '';
            fetchImages();
        });
    });

    document.getElementById('lang-toggle').addEventListener('click', () => {
        state.language = state.language === 'zh-CN' ? 'en-US' : 'zh-CN';
        updateLanguage();
    });

    document.getElementById('close-lightbox').addEventListener('click', () => {
        document.getElementById('lightbox').classList.add('hidden');
    });
}

async function fetchImages() {
    const gallery = document.getElementById('gallery-container');
    const loader = document.getElementById('loading');
    
    loader.classList.remove('hidden');

    if (state.category === 'favorites') {
        loader.classList.add('hidden');
        renderFavorites();
        return;
    }

    let query = state.category === 'random' ? getRandomQuery() : state.category;

    try {
        const url = `https://api.unsplash.com/search/photos?page=${state.page}&query=${query}&per_page=12&client_id=${UNSPLASH_ACCESS_KEY}`;
        
        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.errors ? data.errors[0] : 'API Error');
        }
        
        loader.classList.add('hidden');
        renderImages(data.results);
        state.page++; 
        
    } catch (error) {
        console.error("API错误:", error);
        loader.innerText = `Error: ${error.message}. 请检查浏览器控制台。`;
        if(error.message.includes("OAuth")) {
             loader.innerText = "API Key 无效或权限不足。";
        }
    }
}

function renderImages(images) {
    const gallery = document.getElementById('gallery-container');
    
    if(images.length === 0) {
        gallery.innerHTML = "<p style='text-align:center; color:gray;'>没有找到更多图片。</p>";
        return;
    }

    images.forEach(img => {
        const card = document.createElement('div');
        card.className = 'img-card';
        
        if(state.layout !== 'masonry') card.style.height = '300px';

        card.innerHTML = `
            <img src="${img.urls.small}" alt="${img.alt_description || 'Photo'}" loading="lazy">
            <div class="img-info">
                <span class="photographer">${img.user.name}</span>
                <button class="like-mini" onclick="toggleFavorite('${img.urls.small}', '${img.urls.full}', '${img.user.name}', event)">
                    <i class="${isFavorite(img.urls.small) ? 'fas' : 'far'} fa-heart"></i>
                </button>
            </div>
        `;
        
        card.addEventListener('click', () => openLightbox(img));
        gallery.appendChild(card);
    });
    applyLayout();
}

function renderFavorites() {
    const gallery = document.getElementById('gallery-container');
    gallery.innerHTML = '';
    
    if (state.favorites.length === 0) {
        gallery.innerHTML = `<h2 style="grid-column: 1/-1; text-align: center;">${getTrans('fav_empty')}</h2>`;
        return;
    }

    state.favorites.forEach(fav => {
        const card = document.createElement('div');
        card.className = 'img-card';
        card.innerHTML = `
            <img src="${fav.small}" alt="Favorite">
            <div class="img-info">
                <span class="photographer">${fav.author}</span>
                <button class="like-mini" onclick="toggleFavorite('${fav.small}', null, null, event)">
                    <i class="fas fa-heart" style="color: #e63946;"></i>
                </button>
            </div>
        `;
        gallery.appendChild(card);
    });
    applyLayout();
}

function applyLayout() {
    const gallery = document.getElementById('gallery-container');
    gallery.className = '';
    gallery.classList.add(`layout-${state.layout}`);
}

function openLightbox(imgObj) {
    const lb = document.getElementById('lightbox');
    const imgEl = document.getElementById('lightbox-img');
    
    // 处理可能的 undefined
    imgEl.src = imgObj.urls.regular || imgObj.urls.full || imgObj.urls.small;
    document.getElementById('lightbox-link').href = imgObj.links.html;
    
    const likeBtn = document.getElementById('like-btn');
    const isFav = isFavorite(imgObj.urls.small);
    
    // 传递 full url 用于收藏
    const fullUrl = imgObj.urls.full || imgObj.urls.regular;
    
    likeBtn.onclick = () => {
        toggleFavorite(imgObj.urls.small, fullUrl, imgObj.user.name);
        // 切换图标状态
        const newFavState = !isFavorite(imgObj.urls.small); // 这里逻辑稍微简化
        updateLikeBtnUI(likeBtn, newFavState);
    };

    updateLikeBtnUI(likeBtn, isFav);
    lb.classList.remove('hidden');
}

function toggleFavorite(smallUrl, fullUrl, author, event) {
    event?.stopPropagation();
    const index = state.favorites.findIndex(f => f.small === smallUrl);
    
    if (index === -1) {
        state.favorites.push({ 
            small: smallUrl, 
            full: fullUrl || smallUrl, 
            author: author 
        });
    } else {
        state.favorites.splice(index, 1);
    }
    
    localStorage.setItem('lumina_favs', JSON.stringify(state.favorites));
    
    if (state.category === 'favorites') {
        renderFavorites();
    } else {
        refreshLikeIcons();
    }
}

function isFavorite(url) {
    return state.favorites.some(f => f.small === url);
}

function refreshLikeIcons() {
    document.querySelectorAll('.like-mini').forEach(btn => {
        // 向上找到 img-card，再找 img
        const img = btn.closest('.img-card').querySelector('img');
        if(img && isFavorite(img.src)) {
            btn.querySelector('i').className = 'fas fa-heart';
            btn.querySelector('i').style.color = '#e63946';
        } else {
            btn.querySelector('i').className = 'far fa-heart';
            btn.querySelector('i').style.color = 'white';
        }
    });
}

function updateLikeBtnUI(btn, isFav) {
    const txt = isFav ? getTrans('unsaved') : getTrans('save');
    btn.innerHTML = `<i class="${isFav ? 'fas' : 'far'} fa-heart"></i> ${txt}`;
    btn.style.color = isFav ? '#e63946' : 'white';
}

function updateLanguage() {
    const t = translations[state.language];
    document.title = t.title;
    document.getElementById('loading').innerText = t.loading;
    // 动态更新部分文本
}

function getTrans(key) {
    return translations[state.language][key] || key;
}

function getRandomQuery() {
    const queries = ['wallpaper', 'minimal', 'cyberpunk', 'landscape', 'Abstract', 'colorful', 'neon'];
    return queries[Math.floor(Math.random() * queries.length)];
}
