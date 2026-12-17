import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import SiteFooter from "@/components/SiteFooter";

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
    window.location.href = `mailto:hello@nightreader.app?subject=${encodeURIComponent("NightReader contact")}&body=${body}`;
  };

  return (
    <div className="min-h-screen bg-[#12100c] bg-[radial-gradient(ellipse_at_top,rgba(120,90,40,0.15),transparent_60%)]">
      <div className="max-w-2xl mx-auto px-6 py-14">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-amber-100/50 hover:text-amber-100 transition-colors mb-10">
          <ArrowLeft className="w-4 h-4" /> Back home
        </Link>

        <header className="mb-8">
          <h1 className="font-heading text-4xl md:text-5xl text-amber-50 mb-6">Contact</h1>
          <div className="mx-auto mb-6 w-24 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />
          <p className="text-amber-100/60 text-sm italic">
            Questions, feedback, or just want to say hello? We'd love to hear from you.
          </p>
        </header>

        <a
          href="mailto:hello@nightreader.app"
          className="inline-flex items-center gap-2 mb-8 text-amber-200/80 hover:text-amber-100 transition-colors font-heading"
        >
          <Mail className="w-4 h-4" /> hello@nightreader.app
        </a>

        <form onSubmit={submit} className="space-y-4">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            required
            className="bg-[#1c1610] border-[#3a2f22] text-amber-50 placeholder:text-amber-100/30 font-heading rounded-sm"
          />
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email"
            required
            className="bg-[#1c1610] border-[#3a2f22] text-amber-50 placeholder:text-amber-100/30 font-heading rounded-sm"
          />
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Your message"
            required
            rows={5}
            className="w-full rounded-md border border-[#3a2f22] bg-[#1c1610] px-3 py-2 text-amber-50 placeholder:text-amber-100/30 font-heading text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-300/40"
          />
          <Button
            type="submit"
            className="bg-gradient-to-b from-[#8a6d3b] to-[#6b5330] hover:from-[#9a7d4b] hover:to-[#7b6340] text-amber-50 rounded-sm"
          >
            Send message
          </Button>
        </form>

        <SiteFooter />
      </div>
    </div>
  );
}