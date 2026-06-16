import os
import xml.etree.ElementTree as ET
from datetime import datetime
import requests
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# In-memory cache for release notes
cache = {
    "data": None,
    "last_updated": None
}

def clean_html_content(html_str):
    """
    Cleans HTML content to be safe and clean, and parses it into structured updates.
    """
    if not html_str:
        return []
    
    soup = BeautifulSoup(html_str, 'html.parser')
    updates = []
    
    current_type = None
    current_html = []
    
    for child in soup.contents:
        # Check if the child is an <h3> tag (type header in BQ release notes)
        if child.name == 'h3':
            # Save the previous section if we had one
            if current_type:
                updates.append({
                    "type": current_type,
                    "description": "".join(str(x) for x in current_html).strip()
                })
            current_type = child.get_text().strip()
            current_html = []
        else:
            current_html.append(child)
            
    # Save the final section
    if current_type:
        updates.append({
            "type": current_type,
            "description": "".join(str(x) for x in current_html).strip()
        })
        
    # Fallback: if no <h3> tags were found, treat the whole content as one "General" update
    if not updates and html_str.strip():
        updates.append({
            "type": "Update",
            "description": html_str.strip()
        })
        
    return updates

def fetch_release_notes():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    
    response = requests.get(url, headers=headers, timeout=15)
    response.raise_for_status()
    
    root = ET.fromstring(response.content)
    
    # Atom namespaces
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = []
    for entry_node in root.findall('atom:entry', ns):
        title = entry_node.find('atom:title', ns)
        updated = entry_node.find('atom:updated', ns)
        link_node = entry_node.find("atom:link[@rel='alternate']", ns)
        content_node = entry_node.find('atom:content', ns)
        
        entry_title = title.text.strip() if title is not None else "Unknown Date"
        entry_updated = updated.text.strip() if updated is not None else ""
        entry_link = link_node.attrib.get('href', '') if link_node is not None else ""
        entry_content = content_node.text if content_node is not None else ""
        
        # Parse the inner HTML of the entry to separate distinct features/fixes
        parsed_updates = clean_html_content(entry_content)
        
        entries.append({
            "date": entry_title,
            "updated": entry_updated,
            "link": entry_link,
            "updates": parsed_updates
        })
        
    return entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    if force_refresh or cache["data"] is None:
        try:
            notes = fetch_release_notes()
            cache["data"] = notes
            cache["last_updated"] = datetime.now().isoformat()
        except Exception as e:
            # If fetch fails but we have cached data, fallback to cache
            if cache["data"] is not None:
                return jsonify({
                    "status": "warning",
                    "error": str(e),
                    "last_updated": cache["last_updated"],
                    "notes": cache["data"]
                })
            return jsonify({
                "status": "error",
                "error": f"Failed to fetch release notes: {str(e)}"
            }), 500
            
    return jsonify({
        "status": "success",
        "last_updated": cache["last_updated"],
        "notes": cache["data"]
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
