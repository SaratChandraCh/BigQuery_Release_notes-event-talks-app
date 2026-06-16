document.addEventListener("DOMContentLoaded", () => {
    // State variables
    let allEntries = [];
    let currentFilter = "all";
    let searchQuery = "";
    
    // DOM Elements
    const feedContainer = document.getElementById("feed-container");
    const loader = document.getElementById("loader");
    const brightnessSlider = document.getElementById("brightness-slider");
    const brightnessValue = document.getElementById("brightness-value");
    const exportCsvBtn = document.getElementById("export-csv-btn");
    const refreshBtn = document.getElementById("refresh-btn");
    const refreshIcon = document.getElementById("refresh-icon");
    const lastUpdatedText = document.getElementById("last-updated-text");
    const syncStatusIndicator = document.querySelector(".status-indicator");
    const searchInput = document.getElementById("search-input");
    const clearSearchBtn = document.getElementById("clear-search-btn");
    const filterPills = document.querySelectorAll(".filter-pill");
    const scrollTopBtn = document.getElementById("scroll-top-btn");
    
    // Stats elements
    const countTotal = document.getElementById("count-total");
    const countFeature = document.getElementById("count-feature");
    const countChange = document.getElementById("count-change");
    const countIssue = document.getElementById("count-issue");
    
    // Modal elements
    const tweetModal = document.getElementById("tweet-modal");
    const closeModalBtn = document.getElementById("close-modal-btn");
    const tweetTextarea = document.getElementById("tweet-textarea");
    const charCounter = document.getElementById("char-counter");
    const copyTextBtn = document.getElementById("copy-text-btn");
    const postTweetBtn = document.getElementById("post-tweet-btn");
    const modalWarningMsg = document.getElementById("modal-warning-msg");
    const toast = document.getElementById("toast");
    const toastMessage = document.getElementById("toast-message");

    // Initialize Lucide Icons
    lucide.createIcons();

    // Fetch Release Notes
    async function fetchReleaseNotes(forceRefresh = false) {
        setLoadingState(true);
        try {
            const url = forceRefresh ? "/api/notes?refresh=true" : "/api/notes";
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            
            if (data.status === "success" || data.status === "warning") {
                allEntries = data.notes;
                updateLastUpdatedTime(data.last_updated);
                calculateStats(allEntries);
                renderFeed();
                
                if (data.status === "warning") {
                    showToast("Loaded cached data (feed source currently offline)", "warning");
                }
            } else {
                showToast("Failed to fetch latest release notes.", "error");
            }
        } catch (error) {
            console.error("Error fetching release notes:", error);
            showToast("Failed to fetch release notes. Please try again.", "error");
            renderNoResults("Failed to load updates. Check your connection.");
        } finally {
            setLoadingState(false);
        }
    }

    // Render Skeletons during load states for better UX
    function renderSkeletons() {
        feedContainer.innerHTML = "";
        for (let i = 0; i < 3; i++) {
            const card = document.createElement("div");
            card.className = "skeleton-card shimmer";
            card.innerHTML = `
                <div class="skeleton-header">
                    <div class="skeleton-badge"></div>
                    <div class="skeleton-icon"></div>
                </div>
                <div class="skeleton-text line-1"></div>
                <div class="skeleton-text line-2"></div>
                <div class="skeleton-text line-3"></div>
                <div class="skeleton-footer">
                    <div class="skeleton-btn"></div>
                    <div class="skeleton-btn"></div>
                </div>
            `;
            feedContainer.appendChild(card);
        }
    }

    // Set Loading UI State
    function setLoadingState(isLoading) {
        if (isLoading) {
            renderSkeletons();
            feedContainer.style.display = "flex";
            refreshIcon.classList.add("spinning");
            refreshBtn.disabled = true;
            syncStatusIndicator.classList.add("loading");
            lastUpdatedText.textContent = "Syncing...";
        } else {
            refreshIcon.classList.remove("spinning");
            refreshBtn.disabled = false;
            syncStatusIndicator.classList.remove("loading");
        }
    }

    // Format Timestamp
    function updateLastUpdatedTime(isoString) {
        if (!isoString) {
            lastUpdatedText.textContent = "Never updated";
            return;
        }
        const date = new Date(isoString);
        lastUpdatedText.textContent = `Synced ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }

    // Calculate Dashboard Statistics
    function calculateStats(entries) {
        let total = 0;
        let features = 0;
        let changes = 0;
        let issues = 0;

        entries.forEach(entry => {
            entry.updates.forEach(upd => {
                total++;
                const type = upd.type.toLowerCase();
                if (type.includes("feature")) features++;
                else if (type.includes("change")) changes++;
                else if (type.includes("issue") || type.includes("fix")) issues++;
            });
        });

        countTotal.textContent = total;
        countFeature.textContent = features;
        countChange.textContent = changes;
        countIssue.textContent = issues;
    }

    // Helper to convert HTML content into plain text
    function htmlToPlainText(html) {
        const temp = document.createElement("div");
        temp.innerHTML = html;
        let text = temp.textContent || temp.innerText || "";
        return text.replace(/\s+/g, " ").trim();
    }

    // Twitter-compliant character length calculator
    // Standard URLs count as exactly 23 characters on Twitter/X
    function calculateTwitterLength(text) {
        const urlRegex = /https?:\/\/[^\s]+/g;
        let length = text.length;
        const urls = text.match(urlRegex);
        if (urls) {
            urls.forEach(url => {
                length = length - url.length + 23;
            });
        }
        return length;
    }

    // Render Release Feed items matching current Search & Category filter
    function renderFeed() {
        feedContainer.innerHTML = "";
        
        let filteredCount = 0;

        allEntries.forEach(entry => {
            const matchedUpdates = entry.updates.filter(update => {
                // Filter by category
                if (currentFilter !== "all") {
                    const typeLower = update.type.toLowerCase();
                    if (currentFilter === "feature" && !typeLower.includes("feature")) return false;
                    if (currentFilter === "change" && !typeLower.includes("change")) return false;
                    if (currentFilter === "issue" && !typeLower.includes("issue") && !typeLower.includes("fix")) return false;
                    if (currentFilter === "deprecation" && !typeLower.includes("deprecation")) return false;
                }
                
                // Filter by search query
                if (searchQuery) {
                    const query = searchQuery.toLowerCase();
                    const typeMatches = update.type.toLowerCase().includes(query);
                    const descMatches = update.description.toLowerCase().includes(query);
                    const dateMatches = entry.date.toLowerCase().includes(query);
                    return typeMatches || descMatches || dateMatches;
                }
                
                return true;
            });

            if (matchedUpdates.length > 0) {
                filteredCount += matchedUpdates.length;

                // Create date header
                const dateGroup = document.createElement("div");
                dateGroup.className = "date-group";

                const dateHeader = document.createElement("div");
                dateHeader.className = "date-header";
                dateHeader.innerHTML = `
                    <h3 class="date-title">${entry.date}</h3>
                    <div class="date-line"></div>
                `;
                dateGroup.appendChild(dateHeader);

                // Add updates
                matchedUpdates.forEach(update => {
                    const card = document.createElement("div");
                    const typeClass = getCardTypeClass(update.type);
                    card.className = `update-card ${typeClass}`;
                    
                    const cardHeader = document.createElement("div");
                    cardHeader.className = "update-card-header";
                    
                    // Header badges and links
                    cardHeader.innerHTML = `
                        <span class="update-type-badge">${update.type}</span>
                        ${entry.link ? `
                            <a href="${entry.link}" target="_blank" rel="noopener noreferrer" class="permalink-btn" title="View official release notes">
                                <i data-lucide="external-link"></i>
                            </a>
                        ` : ''}
                    `;
                    card.appendChild(cardHeader);

                    // Content
                    const content = document.createElement("div");
                    content.className = "update-description";
                    const highlightedHtml = highlightSearchTerm(update.description, searchQuery);
                    content.innerHTML = highlightedHtml;
                    card.appendChild(content);

                    // Card Footer (Actions)
                    const footer = document.createElement("div");
                    footer.className = "update-card-footer";
                    
                    // Copy to clipboard action
                    const copyBtn = document.createElement("button");
                    copyBtn.className = "btn-copy-action";
                    copyBtn.innerHTML = `
                        <i data-lucide="copy"></i>
                        <span>Copy</span>
                    `;
                    copyBtn.addEventListener("click", async () => {
                        const cleanText = htmlToPlainText(update.description);
                        const formattedText = `BigQuery Release (${entry.date}) - [${update.type}]:\n${cleanText}`;
                        try {
                            await navigator.clipboard.writeText(formattedText);
                            showToast("Copied update to clipboard!");
                            
                            // Visual success feedback
                            copyBtn.classList.add("copied");
                            copyBtn.innerHTML = `
                                <i data-lucide="check"></i>
                                <span>Copied!</span>
                            `;
                            lucide.createIcons();
                            
                            setTimeout(() => {
                                copyBtn.classList.remove("copied");
                                copyBtn.innerHTML = `
                                    <i data-lucide="copy"></i>
                                    <span>Copy</span>
                                `;
                                lucide.createIcons();
                            }, 1500);
                        } catch (err) {
                            console.error("Failed to copy update text:", err);
                            showToast("Could not copy. Please select manually.", "error");
                        }
                    });

                    // Twitter share action
                    const tweetBtn = document.createElement("button");
                    tweetBtn.className = "btn-tweet-action";
                    tweetBtn.innerHTML = `
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
                        </svg>
                        <span>Tweet Update</span>
                    `;
                    
                    tweetBtn.addEventListener("click", () => {
                        openTweetComposer(entry, update);
                    });
                    
                    footer.appendChild(copyBtn);
                    footer.appendChild(tweetBtn);
                    card.appendChild(footer);
                    dateGroup.appendChild(card);
                });

                feedContainer.appendChild(dateGroup);
            }
        });

        // Re-bind Lucide Icons on newly rendered cards
        lucide.createIcons();

        if (filteredCount === 0) {
            renderNoResults("No release notes match your filters or search query.");
        }
    }

    // Map release type tags to CSS class names
    function getCardTypeClass(type) {
        const typeLower = type.toLowerCase();
        if (typeLower.includes("feature")) return "type-feature";
        if (typeLower.includes("change")) return "type-change";
        if (typeLower.includes("issue") || typeLower.includes("fix")) return "type-issue";
        if (typeLower.includes("deprecation")) return "type-deprecation";
        return "type-general";
    }

    // Render empty search/filter screen
    function renderNoResults(message) {
        feedContainer.innerHTML = `
            <div class="no-results">
                <i data-lucide="search-code"></i>
                <h4>No updates found</h4>
                <p>${message}</p>
                <button id="reset-filters-btn" class="btn btn-secondary btn-sm" style="margin-top: 0.5rem; font-size: 0.8rem; padding: 0.5rem 1rem;">
                    <i data-lucide="rotate-ccw" style="width:12px; height:12px; margin-right:4px;"></i>
                    Reset Filters & Search
                </button>
            </div>
        `;
        lucide.createIcons();

        const resetBtn = document.getElementById("reset-filters-btn");
        if (resetBtn) {
            resetBtn.addEventListener("click", () => {
                searchInput.value = "";
                searchQuery = "";
                clearSearchBtn.style.display = "none";
                currentFilter = "all";
                filterPills.forEach(p => p.classList.remove("active"));
                const allPill = document.querySelector('.filter-pill[data-type="all"]');
                if (allPill) allPill.classList.add("active");
                renderFeed();
            });
        }
    }

    // Tweet Composer Modal Handling
    function openTweetComposer(entry, update) {
        const dateStr = entry.date;
        const typeStr = update.type;
        const rawDesc = htmlToPlainText(update.description);
        const permalink = entry.link || "https://cloud.google.com/bigquery/docs/release-notes";
        
        // Format Draft Message
        // Format layout: BigQuery Release (June 15): [Feature] Use Gemini Cloud Assist to... #BigQuery #GoogleCloud [URL]
        const prefix = `BigQuery Release (${dateStr}): [${typeStr}] `;
        const suffix = ` #BigQuery #GoogleCloud ${permalink}`;
        
        // Twitter counts any URL as exactly 23 characters
        const urlDummyLen = 23;
        const allowedDescLen = 280 - prefix.length - suffix.replace(permalink, "").length - urlDummyLen;
        
        let descSnippet = rawDesc;
        if (rawDesc.length > allowedDescLen) {
            descSnippet = rawDesc.substring(0, allowedDescLen - 3) + "...";
        }
        
        const initialTweetText = `${prefix}${descSnippet}${suffix}`;
        
        tweetTextarea.value = initialTweetText;
        updateCharCounter();
        
        tweetModal.style.display = "flex";
        document.body.style.overflow = "hidden"; // Prevent body scroll
    }

    function closeTweetComposer() {
        tweetModal.style.display = "none";
        document.body.style.overflow = ""; // Re-enable body scroll
    }

    function updateCharCounter() {
        const currentText = tweetTextarea.value;
        const len = calculateTwitterLength(currentText);
        
        charCounter.textContent = len;
        
        // Color coding based on character budget
        charCounter.classList.remove("warning", "danger");
        modalWarningMsg.style.display = "none";
        
        if (len > 280) {
            charCounter.classList.add("danger");
            modalWarningMsg.style.display = "flex";
        } else if (len > 240) {
            charCounter.classList.add("warning");
        }
    }

    // Toast Notifications
    function showToast(message, type = "success") {
        toastMessage.textContent = message;
        
        const toastIcon = toast.querySelector(".toast-icon");
        toast.className = `toast show`;
        
        if (type === "success") {
            toast.style.backgroundColor = "#10b981";
            toastIcon.setAttribute("data-lucide", "check-circle");
        } else if (type === "error") {
            toast.style.backgroundColor = "#ef4444";
            toastIcon.setAttribute("data-lucide", "x-circle");
        } else if (type === "warning") {
            toast.style.backgroundColor = "#f59e0b";
            toastIcon.setAttribute("data-lucide", "alert-triangle");
        }
        
        lucide.createIcons();
        
        setTimeout(() => {
            toast.classList.remove("show");
        }, 3000);
    }

    // Copy Tweet draft text to Clipboard
    async function copyTweetText() {
        try {
            await navigator.clipboard.writeText(tweetTextarea.value);
            showToast("Copied draft to clipboard!");
        } catch (err) {
            console.error("Failed to copy text:", err);
            showToast("Could not copy. Please select and copy manually.", "error");
        }
    }

    // Direct redirection to Twitter/X compose window
    function postTweetToX() {
        const text = tweetTextarea.value;
        const url = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(url, "_blank", "noopener,noreferrer");
        closeTweetComposer();
    }

    // Setup Event Listeners
    refreshBtn.addEventListener("click", () => fetchReleaseNotes(true));
    closeModalBtn.addEventListener("click", closeTweetComposer);
    tweetModal.addEventListener("click", (e) => {
        if (e.target === tweetModal) closeTweetComposer();
    });
    
    tweetTextarea.addEventListener("input", updateCharCounter);
    copyTextBtn.addEventListener("click", copyTweetText);
    postTweetBtn.addEventListener("click", postTweetToX);
    
    // Search listener
    searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value;
        clearSearchBtn.style.display = searchQuery ? "block" : "none";
        renderFeed();
    });
    
    clearSearchBtn.addEventListener("click", () => {
        searchInput.value = "";
        searchQuery = "";
        clearSearchBtn.style.display = "none";
        renderFeed();
        searchInput.focus();
    });
    
    // Filters listener
    filterPills.forEach(pill => {
        pill.addEventListener("click", (e) => {
            filterPills.forEach(p => p.classList.remove("active"));
            
            const selectedPill = e.currentTarget;
            selectedPill.classList.add("active");
            currentFilter = selectedPill.getAttribute("data-type");
            
            renderFeed();
        });
    });

    // Scroll to top button handling
    window.addEventListener("scroll", () => {
        if (window.scrollY > 300) {
            scrollTopBtn.classList.add("show");
        } else {
            scrollTopBtn.classList.remove("show");
        }
    });

    scrollTopBtn.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });

    // Export currently visible release notes to CSV
    function exportToCSV() {
        const csvRows = [];
        // Headers
        csvRows.push(['Date', 'Type', 'Description', 'Link']);
        
        allEntries.forEach(entry => {
            entry.updates.forEach(update => {
                // Apply current category filter
                let matchesFilter = true;
                if (currentFilter !== "all") {
                    const typeLower = update.type.toLowerCase();
                    if (currentFilter === "feature" && !typeLower.includes("feature")) matchesFilter = false;
                    else if (currentFilter === "change" && !typeLower.includes("change")) matchesFilter = false;
                    else if (currentFilter === "issue" && !typeLower.includes("issue") && !typeLower.includes("fix")) matchesFilter = false;
                    else if (currentFilter === "deprecation" && !typeLower.includes("deprecation")) matchesFilter = false;
                }
                
                // Apply search filter
                let matchesSearch = true;
                if (searchQuery) {
                    const query = searchQuery.toLowerCase();
                    const typeMatches = update.type.toLowerCase().includes(query);
                    const descMatches = update.description.toLowerCase().includes(query);
                    const dateMatches = entry.date.toLowerCase().includes(query);
                    matchesSearch = typeMatches || descMatches || dateMatches;
                }
                
                if (matchesFilter && matchesSearch) {
                    const cleanDesc = htmlToPlainText(update.description);
                    // Escape double quotes inside values for CSV safety
                    const escapedDate = entry.date.replace(/"/g, '""');
                    const escapedType = update.type.replace(/"/g, '""');
                    const escapedDesc = cleanDesc.replace(/"/g, '""');
                    const escapedLink = entry.link.replace(/"/g, '""');
                    
                    csvRows.push([
                        `"${escapedDate}"`,
                        `"${escapedType}"`,
                        `"${escapedDesc}"`,
                        `"${escapedLink}"`
                    ]);
                }
            });
        });
        
        if (csvRows.length <= 1) {
            showToast("No data to export", "warning");
            return;
        }
        
        // Build CSV string
        const csvString = csvRows.map(row => row.join(",")).join("\n");
        
        // Trigger download using Blob to support special characters securely
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        
        const dateStr = new Date().toISOString().slice(0, 10);
        link.setAttribute("download", `bigquery_releases_${dateStr}.csv`);
        document.body.appendChild(link);
        link.click();
        
        // Clean up
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast("CSV file exported successfully!");
    }

    // Brightness Slider Handler
    function updateBrightness(val) {
        // Apply brightness filter on body
        document.body.style.filter = `brightness(${val}%)`;
        localStorage.setItem("brightness", val);
        
        // Update readout label text
        if (brightnessValue) {
            brightnessValue.textContent = `${val}%`;
        }
        
        // Dynamic theme switching as a premium touch!
        // If brightness is set high (e.g., >80%), swap to light theme.
        // If brightness is set low (e.g., <=80%), swap to dark theme.
        const isLight = document.body.classList.contains("light-theme");
        if (val > 80 && !isLight) {
            document.body.classList.add("light-theme");
        } else if (val <= 80 && isLight) {
            document.body.classList.remove("light-theme");
        }
    }

    // Initialize Brightness from localStorage
    function initBrightness() {
        const savedBrightness = localStorage.getItem("brightness") || "100";
        brightnessSlider.value = savedBrightness;
        updateBrightness(savedBrightness);
    }

    // Safe Search highlighting helper
    function highlightSearchTerm(html, query) {
        if (!query) return html;
        
        const temp = document.createElement("div");
        temp.innerHTML = html;
        
        const walk = document.createTreeWalker(temp, NodeFilter.SHOW_TEXT, null, false);
        let node;
        const nodesToReplace = [];
        
        while (node = walk.nextNode()) {
            const text = node.nodeValue;
            const index = text.toLowerCase().indexOf(query.toLowerCase());
            // Make sure we are not highlighting text inside script, style, or already highlighted mark tags
            if (index !== -1 && 
                node.parentNode.nodeName !== 'MARK' && 
                node.parentNode.nodeName !== 'SCRIPT' && 
                node.parentNode.nodeName !== 'STYLE') {
                nodesToReplace.push(node);
            }
        }
        
        nodesToReplace.forEach(node => {
            const text = node.nodeValue;
            const regex = new RegExp(`(${escapeRegExp(query)})`, 'gi');
            const span = document.createElement("span");
            span.innerHTML = text.replace(regex, '<mark class="search-highlight">$1</mark>');
            
            while (span.firstChild) {
                node.parentNode.insertBefore(span.firstChild, node);
            }
            node.parentNode.removeChild(node);
        });
        
        return temp.innerHTML;
    }
    
    function escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // Event listeners
    brightnessSlider.addEventListener("input", (e) => {
        updateBrightness(e.target.value);
    });
    exportCsvBtn.addEventListener("click", exportToCSV);

    // Initialize state & load initial feed data
    initBrightness();
    fetchReleaseNotes();
});
