"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion, type Variants } from "framer-motion";
import Reveal from "./Reveal";
import { DoctorBankLogo } from "./GeminiBankLogo";

interface TeamMember {
  name: string;
  role: string;
  specialty: string;
  image: string;
  linkedin: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: "Nethsara Gunathilaka",
    role: "Lead Developer",
    specialty: "Full-Stack Architecture & ADK Integration",
    image: "/team-nethsara.jpg",
    linkedin: "https://www.linkedin.com/in/dumidu-gunathilaka/",
  },
  {
    name: "Indunil Kavishka",
    role: "AI Engineer",
    specialty: "Gemini Multimodal & Agent Pipelines",
    image: "/team-pasindu.jpg",
    linkedin: "https://www.linkedin.com/in/indunil-kavishka",
  },
  {
    name: "Thaksala Madhuwantha",
    role: "UI/UX Designer",
    specialty: "Material 3 & Conversational Experience",
    image: "/team-isuru.jpg",
    linkedin: "https://www.linkedin.com/in/thaksalamadhuwantha",
  },
];

const gridVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.14,
      delayChildren: 0.1,
    },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 32, scale: 0.96 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function About() {
  return (
    <section
      id="about"
      className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 mt-24 md:mt-32 mb-20 relative z-10"
    >
      <Reveal className="flex flex-col items-center text-center mb-12">
        <div className="inline-flex items-center gap-2.5 rounded-full bg-surface-container border border-outline px-4 py-1.5 shadow-sm mb-4">
          <DoctorBankLogo size={22} />
          <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-brand-primary">
            About Us
          </span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground">
          Meet the Team Behind{" "}
          <span className="gemini-gradient-text">Doctor Bank AI</span>
        </h2>

        <p className="mt-3 text-sm sm:text-base text-brand-muted max-w-2xl leading-relaxed">
          &ldquo;We are pioneers in building intelligent systems for financing &amp; banking —
          turning complex paperwork into clear, Gemini-guided conversations.&rdquo;
        </p>
      </Reveal>

      <motion.div
        variants={gridVariants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.18 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 [perspective:1100px]"
      >
        {TEAM_MEMBERS.map((member, index) => (
          <TeamCard key={member.name} member={member} index={index} />
        ))}
      </motion.div>
    </section>
  );
}

function TeamCard({ member, index }: { member: TeamMember; index: number }) {
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rotateX: -yPct * 12, rotateY: xPct * 12 });
  };

  const handlePointerLeave = () => setTilt({ rotateX: 0, rotateY: 0 });

  return (
    <motion.div
      variants={cardVariants}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      animate={{ rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
      className="group relative m3-card p-6 sm:p-7 flex flex-col items-center text-center shadow-lg shadow-black/5 hover:shadow-2xl hover:border-brand-primary/60 transition-colors overflow-hidden [transform-style:preserve-3d]"
    >
      {/* Subtle animated Gemini glow on hover */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none bg-gradient-to-b from-[#4285f4]/10 via-[#9b72cb]/5 to-transparent"
      />

      {/* Animated circular portrait frame */}
      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{
          duration: 4 + index * 0.6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full p-1 gemini-gradient-bg shadow-md mb-5 [transform:translateZ(24px)]"
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-surface-container">
          <Image
            src={member.image}
            alt={`${member.name} — ${member.role}`}
            width={280}
            height={280}
            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      </motion.div>

      <h3 className="text-xl font-extrabold text-foreground group-hover:text-brand-primary transition-colors [transform:translateZ(18px)]">
        {member.name}
      </h3>

      <span className="mt-1.5 inline-flex items-center rounded-full bg-surface-high border border-outline px-3 py-0.5 text-xs font-bold text-brand-primary [transform:translateZ(14px)]">
        {member.role}
      </span>

      <p className="mt-3 text-xs sm:text-sm text-brand-muted leading-relaxed mb-6 [transform:translateZ(10px)]">
        {member.specialty}
      </p>

      <a
        href={member.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white text-xs sm:text-sm font-semibold px-5 py-2.5 shadow-sm group-hover:shadow-md transition-all touch-target [transform:translateZ(20px)]"
      >
        <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
        <span>Connect on LinkedIn</span>
      </a>
    </motion.div>
  );
}
