"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LivePreviewButton } from "@/components/ui/live-preview-button";
import { VideoProject } from "@/types";
import {
  Film,
  Sparkles,
  HardDrive,
  Eye,
  Plus,
  CheckCircle2,
} from "lucide-react";

export default function DashboardOverviewPage() {
  const [projects, setProjects] = useState<VideoProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadProjects() {
      try {
        const res = await fetch("/api/projects");
        const data = await res.json();
        if (data.success && isMounted) {
          setProjects(data.projects);
        }
      } catch (err) {
        console.error("Failed to fetch projects", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadProjects();

    return () => {
      isMounted = false;
    };
  }, []);

  const stats = [
    {
      title: "Total Video Projects",
      value: projects.length.toString(),
      subtext: "In Supabase PostgreSQL",
      icon: Film,
      color: "from-violet-500/20 to-purple-500/20 text-violet-400 border-violet-500/30",
    },
    {
      title: "Featured Showcases",
      value: projects.filter((p) => p.featured).length.toString(),
      subtext: "Pinned on main reel",
      icon: Sparkles,
      color: "from-amber-500/20 to-orange-500/20 text-amber-400 border-amber-500/30",
    },
    {
      title: "Database Layer",
      value: "Supabase + RLS",
      subtext: "Row level security active",
      icon: HardDrive,
      color: "from-sky-500/20 to-blue-500/20 text-sky-400 border-sky-500/30",
    },
    {
      title: "Published Reels",
      value: projects.filter((p) => p.published).length.toString(),
      subtext: "Publicly visible",
      icon: Eye,
      color: "from-emerald-500/20 to-teal-500/20 text-emerald-400 border-emerald-500/30",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-gradient-to-r from-zinc-900/90 via-zinc-900/60 to-zinc-950 p-8 backdrop-blur-md">
        <div className="relative z-10 max-w-2xl space-y-3">
          <Badge variant="purple" size="sm">
            Supabase Powered Studio
          </Badge>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Welcome to your Video Portfolio Hub
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Manage your high-resolution video reels, organize projects by client and category,
            and monitor stream status with secure Supabase Auth and Row Level Security.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <Link href="/dashboard/projects">
              <Button variant="primary" size="sm">
                <Plus className="h-4 w-4 mr-1.5" />
                Add New Project
              </Button>
            </Link>
            <LivePreviewButton />
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Card key={i} className="border-zinc-800/80 bg-zinc-900/50 hover:border-zinc-700/80">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-400">{stat.title}</span>
                  <div className={`p-2 rounded-lg border bg-gradient-to-br ${stat.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-bold text-zinc-100">{stat.value}</div>
                  <p className="text-[11px] text-zinc-500 mt-1">{stat.subtext}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Access & System Architecture Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Projects Preview */}
        <Card className="lg:col-span-2 border-zinc-800/80 bg-zinc-900/50">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Recent Projects</CardTitle>
              <CardDescription>Latest portfolio entries added to Supabase</CardDescription>
            </div>
            <Link href="/dashboard/projects">
              <Button variant="ghost" size="sm" className="text-xs">
                View all
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="py-8 text-center text-xs text-zinc-500">Loading projects...</div>
            ) : (
              projects.slice(0, 3).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3.5 rounded-lg border border-zinc-800/60 bg-zinc-950/40 hover:border-zinc-700/80 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-16 rounded overflow-hidden bg-zinc-800 shrink-0">
                      {p.thumbnail_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={p.thumbnail_url} alt={p.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-zinc-600">
                          <Film className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-zinc-200">{p.title}</h4>
                      <p className="text-[11px] text-zinc-500 font-mono">
                        /{p.slug} • {p.category}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={p.published ? "success" : "warning"} size="sm">
                      {p.published ? "Published" : "Draft"}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* System Architecture Readiness */}
        <Card className="border-zinc-800/80 bg-zinc-900/50">
          <CardHeader>
            <CardTitle>Supabase & Security</CardTitle>
            <CardDescription>PostgreSQL, Auth, & RLS status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3 p-3 rounded-lg border border-zinc-800/60 bg-zinc-950/40">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h5 className="text-xs font-semibold text-zinc-200">Supabase Auth Layer</h5>
                <p className="text-[11px] text-zinc-400">Next.js SSR cookies and middleware session refresh</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg border border-zinc-800/60 bg-zinc-950/40">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h5 className="text-xs font-semibold text-zinc-200">Row Level Security (RLS)</h5>
                <p className="text-[11px] text-zinc-400">Public can only read published; authenticated can write</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg border border-zinc-800/60 bg-zinc-950/40">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h5 className="text-xs font-semibold text-zinc-200">Server Key Isolation</h5>
                <p className="text-[11px] text-zinc-400">Service role key never exposed to client bundles</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
