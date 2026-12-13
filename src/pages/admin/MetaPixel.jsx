import { useState, useEffect } from "react";
import AdminSidebar from "../../components/global/admin/AdminSidebar";
import { Save, Eye, AlertCircle, Copy } from "lucide-react";

const baseUrl = import.meta.env.VITE_APP_URL;

const MetaPixel = () => {
  const [pixelCode, setPixelCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");

  // Example code for reference
  const exampleCode = `<script>
!(function(f,b,e,v,n,t,s){
  if(f.fbq)return;
  n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)
})(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', 'YOUR_PIXEL_ID');
fbq('track', 'PageView');
</script>
<noscript>
<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=YOUR_PIXEL_ID&ev=PageView&noscript=1"/>
</noscript>`;

  // Fetch Meta Pixel code
  useEffect(() => {
    const fetchPixel = async () => {
      try {
        const res = await fetch(`${baseUrl}/meta-pixel`, {
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });
        const data = await res.json();
        
        if (!res.ok || !data.success) throw new Error(data.message);

        setPixelCode(data.resData.pixelCode || "");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchPixel();
  }, []);

  const handleSave = async () => {
    setSuccessMsg("");
    setError("");

    if (!pixelCode.trim()) {
      setError("Please provide the Meta Pixel code");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch(`${baseUrl}/meta-pixel`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          pixelCode: pixelCode.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save");
      }

      setSuccessMsg("Meta Pixel saved successfully! Refresh your site to see changes.");
      setTimeout(() => setSuccessMsg(""), 5000);
      
    } catch (err) {
      console.error('Save error:', err);
      setError(err.message || "Failed to save Meta Pixel");
    } finally {
      setLoading(false);
    }
  };

  const copyExample = () => {
    navigator.clipboard.writeText(exampleCode);
    setSuccessMsg("Example code copied to clipboard!");
    setTimeout(() => setSuccessMsg(""), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex pt-10">
      <AdminSidebar />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 ml-0 sm:ml-64">
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 max-w-4xl">
          <h1 className="text-2xl font-bold text-gray-800 mb-6 flex items-center space-x-3">
            <Eye size={24} className="text-teal-600" />
            <span>Meta Pixel Configuration</span>
          </h1>

          {/* Instructions */}
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start space-x-3">
              <AlertCircle size={20} className="text-blue-600 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-semibold mb-2">How to use:</p>
                <ol className="list-decimal ml-4 space-y-1">
                  <li>Go to Meta Events Manager and copy your complete Pixel code</li>
                  <li>Paste the <strong>entire code block</strong> (including &lt;script&gt; and &lt;noscript&gt; tags) below</li>
                  <li>Click "Save Meta Pixel" to apply changes</li>
                  <li>The code will be automatically injected into your website's head section</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Example Code Box */}
          <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-semibold text-gray-700">Example Format:</span>
              <button
                onClick={copyExample}
                className="flex items-center space-x-1 text-sm text-teal-600 hover:text-teal-700"
              >
                <Copy size={14} />
                <span>Copy Example</span>
              </button>
            </div>
            <pre className="text-xs text-gray-600 overflow-x-auto bg-white p-2 rounded border border-gray-200">
              {exampleCode}
            </pre>
          </div>

          {loading && <p className="text-gray-500">Loading...</p>}

          {error && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 border border-red-400 rounded-lg">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 bg-green-100 text-green-700 border border-green-400 rounded-lg">
              {successMsg}
            </div>
          )}

          {/* Complete Pixel Code */}
          <div className="mb-6">
            <label className="block mb-2 font-semibold text-gray-700">
              Complete Meta Pixel Code
            </label>
            <div className="text-xs text-gray-500 mb-2">
              Paste the entire code block including &lt;script&gt; and &lt;noscript&gt; tags
            </div>
            <textarea
              className="w-full h-64 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:border-teal-600 font-mono text-sm"
              placeholder="Paste your complete Meta Pixel code here..."
              value={pixelCode}
              onChange={(e) => setPixelCode(e.target.value)}
            />
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            className="flex items-center space-x-2 px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={18} />
            <span>{loading ? "Saving..." : "Save Meta Pixel"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MetaPixel;