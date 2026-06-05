import Header from "@/components/Header";
import Hero from "@/components/Hero";
import ResumeForm from "@/components/ResumeForm";

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <Hero />
      <ResumeForm />
      <footer className="text-center text-sm text-gray-400 py-8 border-t border-gray-100">
        ResumePolish — Made with AI
      </footer>
    </div>
  );
}
