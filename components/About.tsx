"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import Reveal from "./Reveal";

interface TeamMember {
  name: string;
  role: string;
  image: string;
  linkedin: string;
}

const teamMembers: TeamMember[] = [
  {
    name: "Nethsara",
    role: "Lead Developer",
    image: "/nethsaraphoto.jpg",
    linkedin: "https://www.linkedin.com/in/dumidu-gunathilaka/",
  },
  {
    name: "Thaksala",
    role: "UI/UX",
    image: "/thaksala.png",
    linkedin: "https://www.linkedin.com/in/thaksalamadhuwantha",
  },
  {
    name: "Indunil",
    role: "QA/Data Analyst",
    image: "/indunil.png",
    linkedin: "https://www.linkedin.com/in/indunil-kavishka",
  },
];

export default function About() {
  return (
    <section
      id="about"
      className="mt-20 md:mt-32 flex flex-col items-center text-center px-4 w-full max-w-7xl mx-auto mb-16 md:mb-24"
    >
      <Reveal className="flex flex-col items-center">
        <p className="tracking-[0.4em] text-xs font-bold text-brand-primary dark:text-white uppercase mb-3">
          ABOUT US
        </p>

        <h3 className="text-4xl md:text-5xl font-black text-black dark:text-white tracking-tight mb-4">
          Meet the Team
        </h3>

        <p className="text-gray-500 dark:text-gray-400 italic text-sm font-medium max-w-xl mb-12">
          "We are Pioneers in Building Intelligence Systems for Financing & Banking."
        </p>
      </Reveal>

      <Reveal className="w-full" delay={0.15}>
        <div className="w-full py-6 md:py-10 flex flex-wrap items-center justify-center gap-6 md:gap-8 [perspective:1000px]">
          {teamMembers.map((member) => (
            <TeamCard key={member.name} member={member} />
          ))}
        </div>
      </Reveal>
    </section>
  );
}

// Sub-component for individual 3D Interactive Card
function TeamCard({ member }: { member: TeamMember }) {
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);

  const handleMouseMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return; // 3D tilt is a mouse-only effect
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;

    setRotateX(-yPct * 15); // Tilt range
    setRotateY(xPct * 15);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  return (
    <motion.div
      onPointerMove={handleMouseMove}
      onPointerLeave={handleMouseLeave}
      animate={{ rotateX, rotateY }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="group relative w-52 md:w-60 shrink-0 bg-white dark:bg-black border border-gray-200 dark:border-gray-800 rounded-3xl p-6 flex flex-col items-center shadow-md hover:shadow-2xl hover:shadow-brand-primary/20 hover:border-brand-primary/50 transition-shadow duration-300 overflow-hidden [transform-style:preserve-3d]"
    >
      {/* Soft Ambient Glow on Hover */}
      <div className="absolute inset-0 bg-linear-to-b from-brand-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

      {/* Profile Avatar */}
      <div className="relative w-24 h-24 rounded-full p-1 bg-linear-to-tr from-brand-primary via-brand-primary to-white shadow-md mb-4 group-hover:scale-105 transition-transform duration-300 [transform:translateZ(20px)]">
        <div className="w-full h-full rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
          <img
            src={member.image}
            alt={member.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300 pointer-events-none"
          />
        </div>
      </div>

      {/* Name & Role */}
      <h4 className="font-bold text-black dark:text-white text-base group-hover:text-brand-primary dark:group-hover:text-white transition-colors duration-300 [transform:translateZ(15px)]">
        {member.name}
      </h4>
      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-6 [transform:translateZ(10px)]">
        {member.role}
      </p>

      {/* Animated LinkedIn Button */}
      <a
        href={member.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="mt-auto inline-flex items-center justify-center gap-2 bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-semibold px-4 py-3 md:py-2.5 rounded-full transition-all duration-300 shadow-sm group-hover:shadow-md group-hover:scale-105 cursor-pointer w-full [transform:translateZ(25px)]"
      >
        <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
        <span>LinkedIn</span>
      </a>
    </motion.div>
  );
}