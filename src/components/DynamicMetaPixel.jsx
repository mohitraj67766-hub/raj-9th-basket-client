// src/components/DynamicMetaPixel.jsx
import { useEffect } from "react";

const baseUrl = import.meta.env.VITE_APP_URL;

const DynamicMetaPixel = () => {
  useEffect(() => {
    const loadPixel = async () => {
      try {
        const res = await fetch(`${baseUrl}/meta-pixel`, {
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });

        const data = await res.json();
        if (!res.ok || !data.success) return;

        const { pixelCode } = data.resData || {};

        if (pixelCode && pixelCode.trim()) {
          // Create a temporary div to parse the HTML
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = pixelCode.trim();

          // Get all child nodes (script and noscript tags)
          const nodes = Array.from(tempDiv.childNodes);

          // Inject each node into the head
          nodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // Clone the node to inject into head
              const clonedNode = node.cloneNode(true);
              
              // If it's a script tag, we need to create a new script element
              // and copy the content (because cloned script tags don't execute)
              if (node.tagName === 'SCRIPT') {
                const newScript = document.createElement('script');
                newScript.type = 'text/javascript';
                newScript.text = node.textContent;
                document.head.appendChild(newScript);
              } else {
                // For noscript or any other tag, just append
                document.head.appendChild(clonedNode);
              }
            }
          });

          console.log('✅ Meta Pixel injected successfully');
        }
      } catch (err) {
        console.error("Failed to load Meta Pixel:", err);
      }
    };

    loadPixel();
  }, []);

  return null;
};

export default DynamicMetaPixel;