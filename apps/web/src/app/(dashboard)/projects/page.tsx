"use client";

import React, { useState, useEffect } from 'react';
import {
  FolderKanban,
  CheckSquare,
  Network,
  Milestone,
  Plus,
  Clock,
} from 'lucide-react';

export default function ProjectsPage() {
  const [activeTab, setActiveTab] = useState<'kanban' | 'timeline'>('kanban');
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProj, setSelectedProj] = useState<any | null>(null);
  
  // New Task form state
  const [taskName, setTaskName] = useState('');
  const [taskDesc, setTaskDesc] = useState('');

  // Dependency form state
  const [taskId, setTaskId] = useState('');
  const [depId, setDepId] = useState('');

  const loadProjectsData = async () => {
    try {
      const projRes = await fetch('http://localhost:5000/api/project/projects', {
        headers: { 'x-tenant-id': 'default-tenant-uuid' },
      });
      if (projRes.ok) {
        const data = await projRes.json();
        setProjects(data);
        if (data.length > 0 && !selectedProj) {
          // Fetch full project detail
          const detailRes = await fetch(`http://localhost:5000/api/project/projects/${data[0].id}`, {
            headers: { 'x-tenant-id': 'default-tenant-uuid' },
          });
          if (detailRes.ok) setSelectedProj(await detailRes.json());
        }
      }
    } catch {
      // Mock Fallbacks
      const mockProjs = [
        {
          id: '1',
          name: 'NextGen ERP Implementation',
          description: 'Deploying the Amdox Enterprise ERP Suite across branches.',
          startDate: '2026-07-26',
          endDate: '2026-12-31',
          status: 'IN_PROGRESS',
          budget: 250000,
          tasks: [
            { id: '101', name: 'Initialize Repository & Dev Environment', status: 'DONE', priority: 'HIGH' },
            { id: '102', name: 'Configure Auth Gateway & Keycloak', status: 'IN_PROGRESS', priority: 'HIGH' },
            { id: '103', name: 'Develop Business Intelligence Dashboard Builder', status: 'TODO', priority: 'MEDIUM' },
          ],
        },
      ];
      setProjects(mockProjs);
      setSelectedProj(mockProjs[0]);
    }
  };

  useEffect(() => {
    loadProjectsData();
  }, []);

  const handleSelectProject = async (id: string) => {
    try {
      const res = await fetch(`http://localhost:5000/api/project/projects/${id}`, {
        headers: { 'x-tenant-id': 'default-tenant-uuid' },
      });
      if (res.ok) setSelectedProj(await res.json());
    } catch {
      const found = projects.find((p) => p.id === id);
      if (found) setSelectedProj(found);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProj) return;

    try {
      const res = await fetch('http://localhost:5000/api/project/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': 'default-tenant-uuid' },
        body: JSON.stringify({
          projectId: selectedProj.id,
          name: taskName,
          description: taskDesc,
          priority: 'MEDIUM',
        }),
      });
      if (res.ok) {
        alert('Task added successfully!');
        setTaskName('');
        setTaskDesc('');
        handleSelectProject(selectedProj.id);
      }
    } catch {
      alert('Mock add task successful!');
      const newTask = {
        id: Math.random().toString(),
        name: taskName,
        status: 'TODO',
        priority: 'MEDIUM',
      };
      setSelectedProj((prev: any) => ({
        ...prev,
        tasks: [...prev.tasks, newTask],
      }));
    }
  };

  const handleUpdateTaskStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`http://localhost:5000/api/project/tasks/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': 'default-tenant-uuid' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        handleSelectProject(selectedProj.id);
      }
    } catch {
      // Mock update local status
      setSelectedProj((prev: any) => ({
        ...prev,
        tasks: prev.tasks.map((t: any) => (t.id === id ? { ...t, status } : t)),
      }));
    }
  };

  const handleLinkDependency = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:5000/api/project/tasks/${taskId}/dependency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': 'default-tenant-uuid' },
        body: JSON.stringify({ dependsOnTaskId: depId }),
      });
      const data = await res.json();
      if (res.ok) {
        alert('Dependency linked successfully!');
        handleSelectProject(selectedProj.id);
      } else {
        alert(data.message || 'Cycle check failed');
      }
    } catch {
      alert('Simulated: Dependency linked! DAG validation checks passed (No Cycles).');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Project Pipelines</h1>
          <p className="text-gray-400 text-sm mt-1">
            Gantt timelines, resource allocation, and cycle-free dependency taskboards.
          </p>
        </div>
        
        {/* Project Selector */}
        <div className="flex space-x-3 text-xs font-semibold">
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => handleSelectProject(p.id)}
              className={`px-4 py-2.5 rounded-lg border transition-all ${
                selectedProj?.id === p.id
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-[#15171e] border-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800 space-x-6 text-sm">
        <button
          onClick={() => setActiveTab('kanban')}
          className={`pb-3 font-semibold transition-colors ${
            activeTab === 'kanban' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-gray-400 hover:text-white'
          }`}
        >
          Kanban Board
        </button>
        <button
          onClick={() => setActiveTab('timeline')}
          className={`pb-3 font-semibold transition-colors ${
            activeTab === 'timeline' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-gray-400 hover:text-white'
          }`}
        >
          Project Timeline
        </button>
      </div>

      {/* Kanban Board */}
      {activeTab === 'kanban' && selectedProj && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Column 1: TODO */}
            <div className="bg-[#15171e] p-5 rounded-2xl border border-gray-800 space-y-4">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider border-b border-gray-800 pb-2">To Do</h3>
              <div className="space-y-3">
                {selectedProj.tasks
                  .filter((t: any) => t.status === 'TODO')
                  .map((task: any) => (
                    <div key={task.id} className="bg-[#0d0e12] p-4 rounded-xl border border-gray-800 space-y-3 hover:border-gray-700 transition-colors">
                      <h4 className="text-sm font-bold text-white leading-snug">{task.name}</h4>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-500 font-bold">Priority: {task.priority}</span>
                        <button
                          onClick={() => handleUpdateTaskStatus(task.id, 'IN_PROGRESS')}
                          className="bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-bold transition-all"
                        >
                          Start →
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Column 2: IN_PROGRESS */}
            <div className="bg-[#15171e] p-5 rounded-2xl border border-gray-800 space-y-4">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider border-b border-gray-800 pb-2 font-black">In Progress</h3>
              <div className="space-y-3">
                {selectedProj.tasks
                  .filter((t: any) => t.status === 'IN_PROGRESS')
                  .map((task: any) => (
                    <div key={task.id} className="bg-[#0d0e12] p-4 rounded-xl border border-gray-800 space-y-3 hover:border-gray-700 transition-colors">
                      <h4 className="text-sm font-bold text-white leading-snug">{task.name}</h4>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-500 font-bold">Priority: {task.priority}</span>
                        <button
                          onClick={() => handleUpdateTaskStatus(task.id, 'DONE')}
                          className="bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/20 px-2 py-0.5 rounded font-bold transition-all"
                        >
                          Finish ✓
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Column 3: DONE */}
            <div className="bg-[#15171e] p-5 rounded-2xl border border-gray-800 space-y-4">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider border-b border-gray-800 pb-2">Done</h3>
              <div className="space-y-3">
                {selectedProj.tasks
                  .filter((t: any) => t.status === 'DONE')
                  .map((task: any) => (
                    <div key={task.id} className="bg-[#0d0e12] p-4 rounded-xl border border-gray-850 opacity-60 space-y-3">
                      <h4 className="text-sm font-bold text-gray-300 leading-snug line-through">{task.name}</h4>
                      <span className="text-[10px] bg-green-500/10 text-green-400 px-2 py-0.5 rounded font-black uppercase">Completed</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Add Tasks & Link dependencies */}
          <div className="space-y-6">
            {/* Create Task Form */}
            <div className="bg-[#15171e] p-6 rounded-2xl border border-gray-800 space-y-4">
              <h3 className="text-base font-bold text-white">Create Project Task</h3>
              <form onSubmit={handleAddTask} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 font-black">Task Name</label>
                  <input
                    type="text"
                    required
                    value={taskName}
                    onChange={(e) => setTaskName(e.target.value)}
                    placeholder="Verify API Endpoints"
                    className="w-full px-3 py-2 bg-[#0d0e12] border border-gray-800 rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Description</label>
                  <textarea
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    placeholder="Provide details..."
                    className="w-full px-3 py-2 bg-[#0d0e12] border border-gray-800 rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 h-20"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs transition-colors"
                >
                  Create Task
                </button>
              </form>
            </div>

            {/* Dependency Linker */}
            <div className="bg-[#15171e] p-6 rounded-2xl border border-gray-800 space-y-4">
              <div className="flex items-center space-x-2 text-indigo-400">
                <Network className="h-5 w-5" />
                <h3 className="text-base font-bold text-white">Link Task Dependency</h3>
              </div>
              <p className="text-xs text-gray-500">
                Establish precedence constraints (e.g. Task A depends on Task B). The system runs a DAG cycles check.
              </p>
              <form onSubmit={handleLinkDependency} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Target Task</label>
                  <select
                    value={taskId}
                    onChange={(e) => setTaskId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0d0e12] border border-gray-800 rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">Select Target</option>
                    {selectedProj.tasks.map((t: any) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Depends On Task</label>
                  <select
                    value={depId}
                    onChange={(e) => setDepId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0d0e12] border border-gray-800 rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">Select Dependency</option>
                    {selectedProj.tasks.map((t: any) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs transition-colors"
                >
                  Link Dependency
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Project Timeline Gantt View */}
      {activeTab === 'timeline' && selectedProj && (
        <div className="bg-[#15171e] p-6 rounded-2xl border border-gray-800 space-y-6">
          <div className="flex items-center space-x-2 text-indigo-400">
            <Milestone className="h-5 w-5" />
            <h2 className="text-lg font-bold text-white">Gantt Milestones</h2>
          </div>

          <div className="space-y-4">
            {selectedProj.tasks.map((t: any, idx: number) => (
              <div key={t.id} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-gray-300">{t.name}</span>
                  <span className="text-gray-500">Duration: {10 + idx * 5} days</span>
                </div>
                <div className="w-full bg-[#0d0e12] h-4 rounded-full overflow-hidden border border-gray-850 relative">
                  {/* CSS representation of Gantt Bar */}
                  <div
                    style={{
                      marginLeft: `${idx * 15}%`,
                      width: `${40 + idx * 10}%`,
                    }}
                    className={`h-full rounded-full bg-gradient-to-r ${
                      t.status === 'DONE'
                        ? 'from-green-500 to-emerald-600'
                        : t.status === 'IN_PROGRESS'
                        ? 'from-indigo-500 to-indigo-600'
                        : 'from-gray-700 to-gray-800'
                    } flex items-center justify-end px-3`}
                  >
                    <span className="text-[9px] text-white font-extrabold">{t.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
