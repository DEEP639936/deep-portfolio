import React, { useMemo, useState } from 'react';
import {
  SKILL_EDGES,
  SKILL_NODES,
  SkillCategory,
  TECHNICAL_SKILL_GROUPS,
} from '../data/portfolio';
import {
  filterSkillNodes,
  getConnectedNodeIds,
} from '../utils/portfolioLogic';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { IconBadge, TechBadgeIcon } from '../components/icons/LuxuryIcons';

const FILTER_CATEGORIES: { id: SkillCategory; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Programming', label: 'Programming' },
  { id: 'AI / ML', label: 'AI / ML' },
  { id: 'Data', label: 'Data' },
  { id: 'Databases', label: 'Databases' },
  { id: 'Cloud', label: 'Cloud' },
  { id: 'Tools', label: 'Tools' },
];

export const SkillsSection: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory>('All');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [pinnedNodeId, setPinnedNodeId] = useState<string>('python');

  const activeNodeId = hoveredNodeId ?? pinnedNodeId;

  const visibleNodes = useMemo(
    () => filterSkillNodes(selectedCategory, SKILL_NODES),
    [selectedCategory]
  );

  const visibleNodeSet = useMemo(
    () => new Set(visibleNodes.map((n) => n.id)),
    [visibleNodes]
  );

  const connectedIds = useMemo(
    () => getConnectedNodeIds(activeNodeId, SKILL_EDGES),
    [activeNodeId]
  );

  const activeNode = useMemo(
    () => SKILL_NODES.find((n) => n.id === activeNodeId) ?? SKILL_NODES[0],
    [activeNodeId]
  );

  const connectedNames = useMemo(() => {
    return SKILL_NODES.filter(
      (n) => n.id !== activeNode.id && connectedIds.has(n.id)
    ).map((n) => n.label);
  }, [activeNode, connectedIds]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, (typeof SKILL_NODES)[number]>();
    for (const n of SKILL_NODES) map.set(n.id, n);
    return map;
  }, []);

  return (
    <section
      id="skills"
      className="relative py-16 sm:py-24 lg:py-32 px-4 sm:px-8 border-t border-[#9CAF88]/30"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-9 sm:gap-12">
        {/* Section Header + Category Filters */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="luxury-eyebrow mb-3">
              04. Skills
            </p>
            <h2
              className="font-display font-semibold tracking-[-0.02em] text-[#1A211C] text-balance leading-[1.02]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Synaptic skill architecture.
            </h2>
            <p className="mt-3 max-w-xl text-sm sm:text-base text-[#525D54]">
              Hover or select any node in the constellation to trace how backend systems, data analytics, and generative AI connect.
            </p>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div
            role="tablist"
            aria-label="Filter skills by category"
            className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#EDF1E8] border border-[#9CAF88]/35 max-w-full"
          >
            {FILTER_CATEGORIES.map((cat, tabIdx) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onKeyDown={(e) => {
                    let nextIdx = -1;
                    if (e.key === 'ArrowRight') nextIdx = (tabIdx + 1) % FILTER_CATEGORIES.length;
                    else if (e.key === 'ArrowLeft')
                      nextIdx = (tabIdx - 1 + FILTER_CATEGORIES.length) % FILTER_CATEGORIES.length;
                    if (nextIdx >= 0) {
                      e.preventDefault();
                      const nextCat = FILTER_CATEGORIES[nextIdx].id;
                      setSelectedCategory(nextCat);
                      const nextVisible = filterSkillNodes(nextCat, SKILL_NODES);
                      if (nextVisible.length > 0 && !nextVisible.some((n) => n.id === pinnedNodeId)) {
                        setPinnedNodeId(nextVisible[0].id);
                      }
                      const parent = e.currentTarget.parentElement;
                      parent?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIdx]?.focus();
                    }
                  }}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    const nextVisible = filterSkillNodes(cat.id, SKILL_NODES);
                    if (
                      nextVisible.length > 0 &&
                      !nextVisible.some((n) => n.id === pinnedNodeId)
                    ) {
                      setPinnedNodeId(nextVisible[0].id);
                    }
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#4E6140] text-[#F7F5EF] font-semibold'
                      : 'text-[#525D54] hover:text-[#1A211C]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Node Graph + Node Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 observatory-panel observatory-grid-lines rounded-2xl p-4 sm:p-6 relative overflow-hidden">
            <svg
              viewBox="0 0 100 66"
              className="w-full h-auto min-h-[280px] sm:min-h-[380px] select-none"
              role="img"
              aria-label="Interactive skill constellation graph"
            >
              <defs>
                <radialGradient id="nodeGlowSage" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#9CAF88" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#9CAF88" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="nodeGlowDeep" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#4E6140" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#4E6140" stopOpacity="0" />
                </radialGradient>
              </defs>

              <circle
                cx="50"
                cy="33"
                r="28"
                fill="none"
                stroke="#9CAF88"
                strokeOpacity="0.38"
                strokeWidth="0.22"
                strokeDasharray="1 1.5"
              />
              <circle
                cx="50"
                cy="33"
                r="16"
                fill="none"
                stroke="#6F855C"
                strokeOpacity="0.32"
                strokeWidth="0.22"
              />

              {/* Edges + Traveling Signal Pulses */}
              {SKILL_EDGES.map((edge, idx) => {
                const src = nodeMap.get(edge.source);
                const dst = nodeMap.get(edge.target);
                if (!src || !dst) return null;

                const bothVisible =
                  visibleNodeSet.has(src.id) && visibleNodeSet.has(dst.id);
                const isHighlighted =
                  edge.source === activeNode.id || edge.target === activeNode.id;

                const y1 = 5 + (src.y / 100) * 56;
                const y2 = 5 + (dst.y / 100) * 56;
                const fromX = edge.source === activeNode.id ? src.x : dst.x;
                const fromY = edge.source === activeNode.id ? y1 : y2;
                const toX = edge.source === activeNode.id ? dst.x : src.x;
                const toY = edge.source === activeNode.id ? y2 : y1;

                return (
                  <g key={`${edge.source}-${edge.target}`}>
                    <line
                      x1={src.x}
                      y1={y1}
                      x2={dst.x}
                      y2={y2}
                      stroke={isHighlighted ? '#4E6140' : '#9CAF88'}
                      strokeOpacity={
                        isHighlighted ? 0.92 : bothVisible ? 0.42 : 0.1
                      }
                      strokeWidth={isHighlighted ? 0.46 : 0.22}
                    />
                    {isHighlighted && !reducedMotion && (
                      <circle r="0.6" fill="#4E6140" opacity="0.95">
                        <animateMotion
                          dur={`${1.65 + (idx % 3) * 0.45}s`}
                          repeatCount="indefinite"
                          path={`M ${fromX} ${fromY} L ${toX} ${toY}`}
                        />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* Nodes */}
              {SKILL_NODES.map((node) => {
                const isVisible = visibleNodeSet.has(node.id);
                const isActive = node.id === activeNode.id;
                const isNeighbor = connectedIds.has(node.id);
                const cy = 5 + (node.y / 100) * 56;
                const radius =
                  node.tier === 'core' ? 1.55 : node.tier === 'primary' ? 1.2 : 0.9;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${cy})`}
                    role="button"
                    tabIndex={isVisible ? 0 : -1}
                    aria-label={`${node.label} (${node.categoryLabel})`}
                    onMouseEnter={() => {
                      if (isVisible) setHoveredNodeId(node.id);
                    }}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onClick={() => {
                      if (isVisible) setPinnedNodeId(node.id);
                    }}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && isVisible) {
                        e.preventDefault();
                        setPinnedNodeId(node.id);
                      }
                    }}
                    className={
                      isVisible ? 'cursor-pointer outline-none' : 'pointer-events-none'
                    }
                    style={{ opacity: isVisible ? 1 : 0.18 }}
                  >
                    {(isActive || isNeighbor) && (
                      <circle
                        r={isActive ? 5.2 : 3.4}
                        fill={
                          isActive
                            ? 'url(#nodeGlowSage)'
                            : 'url(#nodeGlowDeep)'
                        }
                      />
                    )}
                    <circle
                      r={radius}
                      fill={
                        isActive
                          ? '#4E6140'
                          : isNeighbor
                          ? '#9CAF88'
                          : '#FCFAF5'
                      }
                      stroke={
                        isActive
                          ? '#1A211C'
                          : isNeighbor
                          ? '#4E6140'
                          : '#6F855C'
                      }
                      strokeOpacity={isActive || isNeighbor ? 0.95 : 0.72}
                      strokeWidth={isActive ? 0.36 : 0.24}
                    />
                    <text
                      y={-radius - 1.2}
                      textAnchor="middle"
                      fontSize={isActive ? '2.45' : '2.1'}
                      fontFamily="Manrope, sans-serif"
                      fontWeight={isActive || isNeighbor ? 600 : 500}
                      fill={
                        isActive
                          ? '#1A211C'
                          : isNeighbor
                          ? '#2F3A32'
                          : '#525D54'
                      }
                      style={{
                        paintOrder: 'stroke',
                        stroke: '#FCFAF5',
                        strokeWidth: '0.9px',
                        strokeLinejoin: 'round',
                      }}
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Active Node Inspector Card */}
          <div className="lg:col-span-4 observatory-panel-gold rounded-2xl p-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-[11px] font-mono-label tracking-wider text-[#4E6140]">
                Selected Node
              </p>
              <h3 className="font-display text-3xl font-bold tracking-tight text-[#1A211C] mt-2">
                {activeNode.label}
              </h3>
              <p className="text-xs font-mono-label text-[#525D54] mt-1">
                {activeNode.categoryLabel}
              </p>
              <p className="mt-4 text-sm text-[#2E3830] leading-relaxed">
                {activeNode.summary}
              </p>
            </div>

            <div className="border-t border-[#9CAF88]/30 pt-5">
              <p className="text-[11px] font-mono-label tracking-wider text-[#525D54] mb-3">
                Connected Nodes
              </p>
              <div className="flex flex-wrap gap-2">
                {connectedNames.map((name) => {
                  const targetNode = SKILL_NODES.find((n) => n.label === name);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        if (targetNode) setPinnedNodeId(targetNode.id);
                      }}
                      className="px-2.5 py-1 text-xs font-mono-label rounded-md border border-[#9CAF88]/45 bg-[#F7F5EF] text-[#1A211C] hover:border-[#4E6140] hover:bg-[#EDF1E8] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Categorized Technical Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {TECHNICAL_SKILL_GROUPS.filter(
            (g) => selectedCategory === 'All' || g.category === selectedCategory
          ).map((group) => (
            <div
              key={group.title}
              className="group observatory-panel rounded-2xl p-6 flex flex-col gap-4 hover:border-[#4E6140]/55 transition-colors"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IconBadge size="md" variant="glass">
                    <TechBadgeIcon category={group.category} size={18} tone="sage" />
                  </IconBadge>
                  <h3 className="font-display text-2xl font-semibold tracking-tight text-[#1A211C] truncate">
                    {group.title}
                  </h3>
                </div>
                <span className="text-[11px] font-mono-label tabular-nums text-[#4E6140] shrink-0">
                  {String(group.items.length).padStart(2, '0')}
                </span>
              </div>
              <div className="h-px w-full bg-[#9CAF88]/30" aria-hidden="true" />
              <p className="text-sm text-[#3F4A41] leading-relaxed">
                {group.items.join(' · ')}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
