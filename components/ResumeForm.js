import { useState, useEffect, useCallback } from "react";
import { loadStripe } from "@stripe/stripe-js";

export default function ResumeForm() {
  const [input, setInput] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [style, setStyle] = useState("professional");
  const [result, setResult] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);
  const [usage, setUsage] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    const u = parseInt(localStorage.getItem("resumeUsage") || "0");
    setUsage(u);
  }, []);

  const incrementUsage = useCallback(() => {
    const next = usage + 1;
    setUsage(next);
    localStorage.setItem("resumeUsage", String(next));
  }, [usage]);

  const handlePolish = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    if (usage >= 3) return;

    setLoading(true);
    setError("");
    setResult("");
    setAnalysis("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume: input,
          targetRole: targetRole,
          style: style,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      if (data.analysis) setAnalysis(data.analysis);
      setResult(data.polished);
      incrementUsage();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    try {
      const res = await fetch("/api/checkout", { method: "POST" });
      const data = await res.json();
      const stripe = await loadStripe(
        process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
      );
      await stripe.redirectToCheckout({ sessionId: data.sessionId });
    } catch (err) {
      setError("Failed to start checkout: " + err.message);
    }
  };

  const exceeded = usage >= 3;

  const styles = [
    { value: "professional", label: "Professional", desc: "Balanced, polished, interview-ready" },
    { value: "achievement", label: "Achievement-Focused", desc: "Heavy on numbers and business impact" },
    { value: "concise", label: "Concise", desc: "Short, punchy, one-liner bullets" },
    { value: "ats", label: "ATS-Optimized", desc: "Keyword-dense, parser-friendly format" },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 pb-16">
      <form onSubmit={handlePolish} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Target Role (optional)
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Software Engineer, Product Manager"
              className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              disabled={exceeded}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Polish Style
            </label>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
              disabled={exceeded}
            >
              {styles.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-400 mt-1">
              {styles.find((s) => s.value === style)?.desc}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Paste your resume content
          </label>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            className="w-full border border-gray-300 rounded-lg p-4 text-sm font-mono focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            disabled={exceeded}
          />
        </div>

        {!exceeded ? (
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Polishing..." : "Polish My Resume"}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubscribe}
            className="w-full bg-green-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-green-700 transition-colors"
          >
            Upgrade to Pro - Unlimited Polishes
          </button>
        )}

        {error && (
          <p className="text-red-600 text-sm text-center">{error}</p>
        )}
      </form>

      {analysis && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold mb-3 text-gray-800">Key Improvements</h2>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 whitespace-pre-wrap text-sm leading-relaxed">
            {analysis}
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold mb-3 text-gray-800">Polished Resume</h2>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 whitespace-pre-wrap text-sm font-mono leading-relaxed">
            {result}
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(result)}
            className="mt-3 text-sm text-blue-600 hover:text-blue-800 transition-colors"
          >
            Copy to clipboard
          </button>
        </div>
      )}
    </div>
  );
}
