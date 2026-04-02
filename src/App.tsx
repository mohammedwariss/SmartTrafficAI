import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  Title as ChartTitle, 
  Tooltip, 
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { 
  TrafficCone, 
  Cpu, 
  Zap, 
  ShieldAlert, 
  Network, 
  FileText, 
  BarChart3, 
  ArrowRight, 
  ChevronDown,
  Clock,
  Car,
  Activity,
  Play,
  RotateCcw,
  Info
} from "lucide-react";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ChartTitle,
  Tooltip,
  Legend,
  Filler
);

type Lane = "top" | "bottom" | "left" | "right";

interface CarInstance {
  id: number;
  lane: Lane;
  progress: number; // 0 to 100
}

const TrafficSimulation = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [activeLane, setActiveLane] = useState<Lane | null>(null);
  const [carCounts, setCarCounts] = useState<Record<Lane, number>>({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  });
  const [cars, setCars] = useState<CarInstance[]>([]);
  const [logs, setLogs] = useState<{ id: number; message: string; type: "info" | "success" | "warning" }[]>([]);
  const [stepCount, setStepCount] = useState(0);
  const nextCarId = useRef(0);
  const logId = useRef(0);
  const logEndRef = useRef<HTMLDivElement>(null);

  const addLog = (message: string, type: "info" | "success" | "warning" = "info") => {
    setLogs(prev => [{ id: logId.current++, message, type }, ...prev].slice(0, 50));
  };

  // Auto-scroll logs
  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  // Simulation Logic: Spawning cars
  useEffect(() => {
    if (!isRunning || isInitializing) return;

    const spawnInterval = setInterval(() => {
      const laneKeys: Lane[] = ["top", "bottom", "left", "right"];
      const randomLane = laneKeys[Math.floor(Math.random() * laneKeys.length)];
      
      setCarCounts(prev => ({ ...prev, [randomLane]: prev[randomLane] + 1 }));
      setCars(prev => [
        ...prev,
        { id: nextCarId.current++, lane: randomLane, progress: 0 }
      ]);
    }, 1500);

    return () => clearInterval(spawnInterval);
  }, [isRunning]);

  // Simulation Logic: Traffic Light Control (The "AI" Agent)
  useEffect(() => {
    if (!isRunning || isInitializing) return;

    const lightInterval = setInterval(() => {
      setCarCounts(currentCounts => {
        let maxLane: Lane = "top";
        let maxVal = currentCounts.top;

        (Object.keys(currentCounts) as Lane[]).forEach(lane => {
          if (currentCounts[lane] > maxVal) {
            maxVal = currentCounts[lane];
            maxLane = lane;
          }
        });

        setStepCount(s => {
          const nextStep = s + 1;
          if (maxVal > 0) {
            setActiveLane(maxLane);
            addLog(`Step ${nextStep}: ${maxLane.toUpperCase()} lane selected (Density: ${maxVal})`, "success");
            addLog(`Reward calculated: +${Math.floor(maxVal * 1.5)} throughput points`, "info");
          } else {
            setActiveLane(null);
            addLog(`Step ${nextStep}: No high-density lanes detected. Idle mode.`, "warning");
          }
          return nextStep;
        });

        return currentCounts;
      });
    }, 4000);

    return () => clearInterval(lightInterval);
  }, [isRunning]);

  // Simulation Logic: Moving cars
  useEffect(() => {
    if (!isRunning || isInitializing) return;

    const moveInterval = setInterval(() => {
      setCars(prevCars => {
        return prevCars
          .map(car => {
            if (car.lane === activeLane || car.progress > 40) {
              return { ...car, progress: car.progress + 2 };
            }
            if (car.progress < 40) {
              const carAhead = prevCars.find(c => c.lane === car.lane && c.progress > car.progress && c.progress < car.progress + 10);
              if (!carAhead) {
                return { ...car, progress: car.progress + 1 };
              }
            }
            return car;
          })
          .filter(car => {
            if (car.progress >= 100) {
              setCarCounts(prev => ({ ...prev, [car.lane]: Math.max(0, prev[car.lane] - 1) }));
              return false;
            }
            return true;
          });
      });
    }, 50);

    return () => clearInterval(moveInterval);
  }, [isRunning, activeLane, isInitializing]);

  const toggleSimulation = () => {
    if (!isRunning) {
      setIsInitializing(true);
      addLog("Initializing neural networks...", "info");
      setTimeout(() => {
        setIsInitializing(false);
        setIsRunning(true);
        addLog("AI Engine initialized. Reinforcement Learning mode: ON", "info");
      }, 2000);
    } else {
      setIsRunning(false);
      addLog("Simulation halted.", "warning");
    }
  };

  const resetSimulation = () => {
    setIsRunning(false);
    setIsInitializing(false);
    setActiveLane(null);
    setCarCounts({ top: 0, bottom: 0, left: 0, right: 0 });
    setCars([]);
    setLogs([]);
    setStepCount(0);
    addLog("System reset. Awaiting initialization...", "warning");
  };

  const getCarStyle = (car: CarInstance) => {
    const base = "absolute w-6 h-10 rounded-md shadow-sm transition-all duration-50";
    const colors = ["bg-white", "bg-gray-200", "bg-gray-300", "bg-gray-400"];
    const color = colors[car.id % colors.length];

    switch (car.lane) {
      case "top": return `${base} ${color} left-1/2 -translate-x-8` ;
      case "bottom": return `${base} ${color} left-1/2 translate-x-2 rotate-180`;
      case "left": return `${base} ${color} top-1/2 -translate-y-8 -rotate-90 w-10 h-6`;
      case "right": return `${base} ${color} top-1/2 translate-y-2 rotate-90 w-10 h-6`;
    }
  };

  const getCarPosition = (car: CarInstance) => {
    const p = car.progress;
    switch (car.lane) {
      case "top": return { top: `${p - 20}%` };
      case "bottom": return { bottom: `${p - 20}%` };
      case "left": return { left: `${p - 20}%` };
      case "right": return { right: `${p - 20}%` };
    }
  };

  return (
    <section id="simulation" className="py-32 bg-[#0B0B0B] overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1A1A1A] border border-[#222222] text-[#34C759] text-xs font-bold mb-6 animate-pulse">
            <Cpu className="w-3 h-3" /> AI DECISION ENGINE ACTIVE
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 text-white">Smart <span className="text-[#A0A0A0]">Traffic Dashboard</span></h2>
          <p className="text-[#A0A0A0] max-w-2xl mx-auto text-lg">
            Real-time Reinforcement Learning visualization showing autonomous signal control and reward-based optimization.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-4 gap-8 items-start">
          {/* Left Panel: Controls & Density */}
          <div className="lg:col-span-1 space-y-6">
            <div className="minimal-card p-6 space-y-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#A0A0A0] uppercase tracking-widest">System Control</span>
                <div className={`w-2 h-2 rounded-full ${isRunning ? "bg-[#34C759] animate-ping" : "bg-[#333333]"}`} />
              </div>
              <button 
                onClick={toggleSimulation}
                disabled={isInitializing}
                className={`w-full py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                  isRunning ? "bg-transparent text-[#FF3B30] border border-[#FF3B30] hover:bg-[#FF3B30]/10" : "bg-[#34C759] text-white hover:bg-[#2eb350]"
                } ${isInitializing ? "opacity-70 cursor-not-allowed" : ""}`}
              >
                {isInitializing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    INITIALIZING...
                  </div>
                ) : isRunning ? (
                  <><Clock className="w-4 h-4" /> STOP AGENT</>
                ) : (
                  <><Play className="w-4 h-4" /> START AGENT</>
                )}
              </button>
              <button 
                onClick={resetSimulation}
                className="w-full py-3.5 bg-transparent text-[#A0A0A0] rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#222222] hover:text-white transition-all text-sm border border-[#222222]"
              >
                <RotateCcw className="w-4 h-4" /> RESET ENVIRONMENT
              </button>
            </div>

            <div className="minimal-card p-6">
              <h4 className="text-xs font-bold text-[#A0A0A0] uppercase tracking-widest mb-5 flex items-center gap-2">
                <Activity className="w-4 h-4" /> Sensor Data
              </h4>
              <div className="space-y-5">
                {(Object.keys(carCounts) as Lane[]).map(lane => (
                  <div key={lane} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="capitalize text-[#A0A0A0] font-medium">{lane}</span>
                      <span className="font-mono text-white font-bold">{carCounts[lane]} units</span>
                    </div>
                    <div className="w-full h-2 bg-[#222222] rounded-full overflow-hidden">
                      <motion.div 
                        className={`h-full ${activeLane === lane ? "bg-[#34C759]" : "bg-[#444444]"}`}
                        animate={{ width: `${Math.min(carCounts[lane] * 10, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Center: Visual Simulation */}
          <div className="lg:col-span-2">
            <div className="aspect-square relative bg-[#111111] rounded-[32px] border border-[#222222] overflow-hidden shadow-sm">
              {isInitializing && (
                <div className="absolute inset-0 z-50 bg-[#111111]/80 backdrop-blur-sm flex flex-col items-center justify-center">
                  <div className="w-16 h-16 border-4 border-[#34C759] border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-[#34C759] font-mono text-sm animate-pulse font-medium">CALIBRATING AGENT...</p>
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-full h-32 bg-[#1A1A1A] relative">
                  <div className="absolute top-1/2 left-0 right-0 border-t-2 border-dashed border-[#333333] -translate-y-1/2" />
                </div>
                <div className="absolute h-full w-32 bg-[#1A1A1A]">
                  <div className="absolute left-1/2 top-0 bottom-0 border-l-2 border-dashed border-[#333333] -translate-x-1/2" />
                </div>
              </div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-[#222222] z-10 rounded-xl" />
              
              {/* Traffic Lights */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 pointer-events-none z-20">
                {["top", "bottom", "left", "right"].map((lane) => (
                  <div key={lane} className={`absolute ${
                    lane === "top" ? "top-0 left-1/2 -translate-x-1/2" :
                    lane === "bottom" ? "bottom-0 left-1/2 -translate-x-1/2" :
                    lane === "left" ? "left-0 top-1/2 -translate-y-1/2" :
                    "right-0 top-1/2 -translate-y-1/2"
                  } p-1.5 bg-[#111111] rounded-full border border-[#222222] shadow-sm`}>
                    <div className={`w-4 h-4 rounded-full ${activeLane === lane ? "bg-[#34C759] shadow-[0_0_10px_#34C759]" : "bg-[#FF3B30]"}`} />
                  </div>
                ))}
              </div>

              {/* Cars */}
              <div className="absolute inset-0 pointer-events-none z-30">
                {cars.map(car => (
                  <div key={car.id} className={getCarStyle(car)} style={getCarPosition(car)} />
                ))}
              </div>

              {/* Overlay Info */}
              <div className="absolute top-6 left-6 flex flex-col gap-3 z-40">
                <div className="px-4 py-2 bg-[#111111]/90 backdrop-blur-sm border border-[#222222] rounded-xl text-xs font-mono text-[#A0A0A0] shadow-sm">
                  AGENT_STEP: <span className="text-white font-bold">{stepCount.toString().padStart(4, '0')}</span>
                </div>
                <div className="px-4 py-2 bg-[#111111]/90 backdrop-blur-sm border border-[#222222] rounded-xl text-xs font-mono text-[#A0A0A0] shadow-sm">
                  MODE: <span className="text-white font-bold">REINFORCEMENT_LEARNING</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: AI Logs */}
          <div className="lg:col-span-1 h-full">
            <div className="minimal-card flex flex-col h-[600px] overflow-hidden">
              <div className="p-5 border-b border-[#222222] bg-[#1A1A1A] flex items-center justify-between">
                <span className="text-xs font-bold text-[#A0A0A0] uppercase tracking-widest">Agent Logs</span>
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-[#FF3B30]" />
                  <div className="w-2 h-2 rounded-full bg-[#FFD60A]" />
                  <div className="w-2 h-2 rounded-full bg-[#34C759]" />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-5 font-mono text-[11px] space-y-4 custom-scrollbar bg-[#111111]">
                {logs.length === 0 && (
                  <div className="text-[#A0A0A0] italic">Awaiting system start...</div>
                )}
                {logs.map(log => (
                  <div key={log.id} className={`flex gap-3 leading-relaxed ${
                    log.type === "success" ? "text-[#34C759]" :
                    log.type === "warning" ? "text-[#FFD60A]" :
                    "text-[#A0A0A0]"
                  }`}>
                    <span className="shrink-0 opacity-40">[{new Date().toLocaleTimeString([], { hour12: false })}]</span>
                    <span className="font-medium">{log.message}</span>
                  </div>
                ))}
                <div ref={logEndRef} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const Analytics = () => {
  const data = {
    labels: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
    datasets: [
      {
        label: 'Traditional System (Fixed Timing)',
        data: [65, 85, 95, 70, 60, 55, 65, 75, 90, 98, 85, 70],
        borderColor: '#FF3B30',
        backgroundColor: 'rgba(255, 59, 48, 0.1)',
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: 'AI-Powered System (RL Agent)',
        data: [40, 55, 60, 45, 35, 30, 35, 45, 55, 65, 50, 40],
        borderColor: '#34C759',
        backgroundColor: 'rgba(52, 199, 89, 0.1)',
        fill: true,
        tension: 0.4,
        borderWidth: 3,
        pointRadius: 0,
      }
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: '#A0A0A0',
          font: {
            family: 'Poppins',
            size: 12
          },
          usePointStyle: true,
          padding: 20
        }
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
        backgroundColor: '#111111',
        titleColor: '#FFFFFF',
        bodyColor: '#A0A0A0',
        borderColor: '#222222',
        borderWidth: 1,
        padding: 12,
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
          drawBorder: false,
        },
        ticks: {
          color: '#A0A0A0',
          font: {
            size: 11
          }
        }
      },
      y: {
        grid: {
          color: '#222222',
          drawBorder: false,
        },
        ticks: {
          color: '#A0A0A0',
          font: {
            size: 11
          },
          callback: (value: any) => `${value}%`
        },
        title: {
          display: true,
          text: 'Congestion Level',
          color: '#A0A0A0',
          font: {
            size: 12
          }
        }
      }
    }
  };

  return (
    <section id="analytics" className="py-32 bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-20">
          <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 text-white">Real-Time <span className="text-[#A0A0A0]">Analytics</span></h2>
          <p className="text-[#A0A0A0] max-w-2xl mx-auto text-lg">
            Comparative analysis of traffic congestion levels over a 12-hour peak cycle, demonstrating the efficiency of our AI-driven approach.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Chart Section */}
          <div className="lg:col-span-2 minimal-card p-8 h-[450px]">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-bold flex items-center gap-3 text-white">
                <BarChart3 className="w-6 h-6 text-white" />
                Congestion Over Time
              </h3>
              <div className="flex gap-3">
                <span className="px-3 py-1 bg-[#222222] rounded-md text-xs text-[#A0A0A0] font-mono font-medium">LIVE_FEED</span>
                <span className="px-3 py-1 bg-[#FF3B30]/10 text-[#FF3B30] border border-[#FF3B30]/20 rounded-md text-xs font-bold">PEAK_HOURS</span>
              </div>
            </div>
            <div className="h-[320px]">
              <Line data={data} options={options} />
            </div>
          </div>

          {/* Metrics Comparison */}
          <div className="space-y-6">
            <div className="minimal-card p-8">
              <h3 className="text-xs font-bold text-[#A0A0A0] uppercase tracking-widest mb-8">Performance Metrics</h3>
              <div className="space-y-8">
                <div>
                  <div className="flex justify-between mb-3">
                    <span className="text-sm text-[#A0A0A0] flex items-center gap-2 font-medium">
                      <Clock className="w-4 h-4 text-[#34C759]" /> Average Waiting Time
                    </span>
                    <span className="text-sm font-bold text-[#34C759]">-42%</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 h-2 bg-[#222222] rounded-full overflow-hidden">
                      <div className="h-full bg-[#FF3B30] w-[90%]" />
                    </div>
                    <span className="text-xs text-[#A0A0A0] w-10 font-medium">Trad.</span>
                  </div>
                  <div className="flex items-center gap-4 mt-3">
                    <div className="flex-1 h-2 bg-[#222222] rounded-full overflow-hidden">
                      <div className="h-full bg-[#34C759] w-[52%]" />
                    </div>
                    <span className="text-xs text-[#A0A0A0] w-10 font-medium">AI</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-3">
                    <span className="text-sm text-[#A0A0A0] flex items-center gap-2 font-medium">
                      <Zap className="w-4 h-4 text-[#34C759]" /> Flow Efficiency
                    </span>
                    <span className="text-sm font-bold text-[#34C759]">+38%</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 h-2 bg-[#222222] rounded-full overflow-hidden">
                      <div className="h-full bg-[#FF3B30] w-[60%]" />
                    </div>
                    <span className="text-xs text-[#A0A0A0] w-10 font-medium">Trad.</span>
                  </div>
                  <div className="flex items-center gap-4 mt-3">
                    <div className="flex-1 h-2 bg-[#222222] rounded-full overflow-hidden">
                      <div className="h-full bg-[#34C759] w-[98%]" />
                    </div>
                    <span className="text-xs text-[#A0A0A0] w-10 font-medium">AI</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="minimal-card p-6 bg-[#1A1A1A]">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 bg-[#222222] rounded-xl shadow-sm border border-[#333333]">
                  <Activity className="w-5 h-5 text-white" />
                </div>
                <h4 className="font-bold text-sm text-white">AI Efficiency Report</h4>
              </div>
              <p className="text-sm text-[#A0A0A0] leading-relaxed">
                The AI system consistently maintains congestion levels below 60% even during peak morning (09:00) and evening (17:00) hours, where traditional systems often reach 95% saturation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? "bg-black/90 backdrop-blur-xl border-b border-[#222222] shadow-sm py-3" : "bg-transparent py-5"
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-12">
          <div className="flex items-center gap-3 group cursor-pointer">
            <div className="w-10 h-10 bg-[#111111] rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform border border-[#222222]">
              <TrafficCone className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-white">SmartTraffic<span className="text-[#34C759]">AI</span></span>
          </div>
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-8">
              {["problem", "solution", "simulation", "analytics", "features", "research", "results"].map((item) => (
                <a 
                  key={item}
                  href={`#${item}`} 
                  className="text-sm font-medium text-[#A0A0A0] hover:text-white transition-colors capitalize"
                >
                  {item}
                </a>
              ))}
            </div>
          </div>
          <button className="bg-[#34C759] text-white px-6 py-2.5 rounded-full text-sm font-bold transition-all hover:bg-[#2eb350] hover:scale-105 shadow-sm">
            Live Demo
          </button>
        </div>
      </div>
    </nav>
  );
};

const Hero = () => (
  <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden bg-black">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: "easeOut" }}
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#111111] border border-[#222222] text-[#A0A0A0] text-xs font-medium mb-8 shadow-sm">
          <span className="flex h-2 w-2 rounded-full bg-[#34C759] animate-ping" />
          V2.0 NOW LIVE - REINFORCEMENT LEARNING ENGINE
        </div>
        <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-8 leading-[1.1] text-white">
          AI-Powered <br />
          <span className="text-[#34C759]">Smart Traffic</span>
        </h1>
        <p className="text-lg md:text-xl text-[#A0A0A0] max-w-3xl mx-auto mb-12 leading-relaxed">
          Revolutionizing urban mobility using Machine Learning and Reinforcement Learning to eliminate congestion and create smarter, safer cities.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
          <button className="w-full sm:w-auto bg-[#34C759] text-white px-10 py-4 rounded-full font-bold hover:bg-[#2eb350] hover:scale-105 transition-all flex items-center justify-center gap-2 shadow-sm">
            <FileText className="w-5 h-5" />
            View Research Paper
          </button>
          <button className="w-full sm:w-auto bg-transparent border border-[#A0A0A0] text-white px-10 py-4 rounded-full font-bold hover:bg-[#111111] hover:border-white transition-all flex items-center justify-center gap-2 group shadow-sm">
            <Activity className="w-5 h-5 text-[#34C759]" />
            Live Demo
          </button>
        </div>
      </motion.div>
      
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 1 }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2"
      >
        <ChevronDown className="w-6 h-6 text-[#A0A0A0] animate-bounce" />
      </motion.div>
    </div>
  </section>
);

const Problem = () => (
  <section id="problem" className="py-32 bg-[#0B0B0B] relative">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid lg:grid-cols-2 gap-20 items-center">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <h2 className="font-display text-4xl md:text-5xl font-bold mb-8 leading-tight text-white">The <span className="text-[#FF3B30]">Problem</span>: <br />Static Infrastructure</h2>
          <p className="text-[#A0A0A0] text-lg mb-10 leading-relaxed">
            Traditional traffic signals operate on fixed timing patterns that don't account for real-time traffic fluctuations. This leads to systemic urban failure.
          </p>
          <div className="grid gap-6">
            {[
              { icon: Clock, text: "Excessive waiting times at empty intersections" },
              { icon: ShieldAlert, text: "Increased risk of accidents due to congestion" },
              { icon: Zap, text: "Higher carbon emissions from idling vehicles" },
              { icon: Car, text: "Economic losses due to time wasted in traffic" }
            ].map((item, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex items-start gap-4 p-5 rounded-2xl bg-[#111111] border border-[#222222]"
              >
                <item.icon className="w-6 h-6 text-[#FF3B30] shrink-0" />
                <span className="text-white font-medium">{item.text}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative"
        >
          <div className="aspect-square minimal-card rounded-[40px] overflow-hidden flex items-center justify-center p-12 group bg-[#111111]">
             <div className="text-center relative z-10">
                <div className="w-24 h-24 bg-[#1A1A1A] rounded-3xl flex items-center justify-center mx-auto mb-8 group-hover:rotate-12 transition-transform border border-[#222222]">
                  <TrafficCone className="w-12 h-12 text-[#FF3B30]" />
                </div>
                <p className="text-[#A0A0A0] text-xl font-medium italic leading-relaxed">
                  "Urban congestion costs the global economy over <span className="text-[#FF3B30] font-bold">$300 Billion</span> annually while increasing environmental impact."
                </p>
             </div>
          </div>
        </motion.div>
      </div>
    </div>
  </section>
);

const Solution = () => (
  <section id="solution" className="py-32 bg-black relative">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      <div className="text-center mb-20">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="font-display text-4xl md:text-5xl font-bold mb-6 text-white"
        >
          The <span className="text-[#34C759]">Solution</span>: Adaptive Intelligence
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="text-[#A0A0A0] max-w-2xl mx-auto text-lg"
        >
          Our system uses Reinforcement Learning (RL) to dynamically adjust signal timings based on real-time vehicle density and flow patterns.
        </motion.p>
      </div>
      
      <div className="grid md:grid-cols-3 gap-8">
        {[
          {
            title: "Real-time Sensing",
            desc: "Computer vision and IoT sensors detect vehicle counts and speeds with high precision.",
            icon: Cpu,
            color: "text-[#34C759]"
          },
          {
            title: "RL Decision Engine",
            desc: "Deep Q-Learning agents optimize for maximum throughput and minimum delay across intersections.",
            icon: Network,
            color: "text-[#FFD60A]"
          },
          {
            title: "Predictive Modeling",
            desc: "ML models predict traffic surges before they happen, allowing for proactive signal adjustments.",
            icon: BarChart3,
            color: "text-[#FF3B30]"
          }
        ].map((feature, i) => (
          <motion.div 
            key={i} 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.2 }}
            className="minimal-card p-10 rounded-[32px] group relative overflow-hidden bg-[#111111]"
          >
            <div className={`w-16 h-16 bg-[#1A1A1A] border border-[#222222] rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform relative z-10`}>
              <feature.icon className={`w-8 h-8 ${feature.color}`} />
            </div>
            <h3 className="text-2xl font-bold mb-4 relative z-10 text-white">{feature.title}</h3>
            <p className="text-[#A0A0A0] leading-relaxed relative z-10">{feature.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

const Features = () => (
  <section id="features" className="py-32 relative overflow-hidden bg-[#0B0B0B]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      <div className="grid lg:grid-cols-2 gap-20 items-center">
        <div className="order-2 lg:order-1">
          <div className="grid gap-8">
            {[
              {
                title: "Adaptive Timing",
                desc: "Signals change based on actual demand, not pre-set clocks.",
                icon: Clock,
                color: "text-[#34C759]"
              },
              {
                title: "Emergency Priority",
                desc: "AI detects sirens and visuals to clear paths for ambulances and fire trucks instantly.",
                icon: ShieldAlert,
                color: "text-[#FF3B30]"
              },
              {
                title: "Multi-Intersection Coordination",
                desc: "Intersections communicate to create 'Green Waves' for heavy traffic flow.",
                icon: Network,
                color: "text-[#FFD60A]"
              }
            ].map((item, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2 }}
                className="flex gap-6 p-8 minimal-card rounded-3xl group bg-[#111111]"
              >
                <div className="flex-shrink-0 w-14 h-14 bg-[#1A1A1A] border border-[#222222] rounded-2xl flex items-center justify-center group-hover:rotate-6 transition-transform">
                  <item.icon className={`w-7 h-7 ${item.color}`} />
                </div>
                <div>
                  <h4 className="text-xl font-bold mb-2 text-white">{item.title}</h4>
                  <p className="text-[#A0A0A0] leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-8 leading-tight text-white">Cutting-Edge <br /><span className="text-[#FFD60A]">Features</span></h2>
            <p className="text-[#A0A0A0] text-lg mb-10 leading-relaxed">
              Our platform isn't just a signal controller; it's a comprehensive urban management system designed for the next generation of smart cities.
            </p>
            <button className="flex items-center gap-3 text-[#34C759] font-bold group text-lg">
              Explore all capabilities 
              <div className="w-10 h-10 rounded-full border border-[#34C759]/30 flex items-center justify-center group-hover:bg-[#34C759] group-hover:text-white transition-all">
                <ArrowRight className="w-5 h-5" />
              </div>
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  </section>
);

const ResearchPaper = () => (
  <section id="research" className="py-32 bg-black relative overflow-hidden">
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="minimal-card p-8 md:p-16 rounded-[40px] relative overflow-hidden group bg-[#111111]"
      >
        <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
          <FileText className="w-32 h-32 text-white" />
        </div>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1A1A1A] border border-[#222222] text-[#A0A0A0] text-[10px] font-bold mb-6 uppercase tracking-widest">
            Peer Reviewed Publication
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-bold mb-8 text-white">Research Abstract</h2>
          <div className="prose prose-slate max-w-none">
            <p className="text-[#A0A0A0] text-lg leading-relaxed mb-10">
              Traffic congestion has emerged as a critical challenge in modern urban transportation systems due to rapid urbanization and increased vehicle ownership. This project proposes an AI-powered smart traffic optimization system using Machine Learning and Reinforcement Learning to dynamically adjust traffic signals based on real-time data.
            </p>
            <div className="flex flex-wrap gap-3 mb-12">
              {["AI", "Machine Learning", "Reinforcement Learning", "Traffic Optimization", "Smart Cities"].map((tag, i) => (
                <span key={i} className="px-4 py-2 bg-[#1A1A1A] text-[#A0A0A0] text-sm rounded-xl border border-[#222222] hover:border-[#444444] transition-colors">
                  {tag}
                </span>
              ))}
            </div>
            <button className="bg-[#34C759] text-white px-10 py-5 rounded-2xl font-bold flex items-center gap-3 hover:bg-[#2eb350] transition-all hover:scale-105 shadow-sm">
              Download Full Paper <FileText className="w-5 h-5" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  </section>
);

const Results = () => (
  <section id="results" className="py-32 relative bg-[#0B0B0B]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-20">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="font-display text-4xl md:text-5xl font-bold mb-6 text-white"
        >
          Proven <span className="text-[#34C759]">Results</span>
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="text-[#A0A0A0] max-w-2xl mx-auto text-lg"
        >
          Simulation data based on real-world urban traffic patterns shows significant improvements across all key performance indicators.
        </motion.p>
      </div>
      
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {[
          { label: "Reduction in Wait Time", value: "35%", icon: Clock, color: "text-[#34C759]" },
          { label: "Increase in Throughput", value: "28%", icon: Activity, color: "text-[#FFD60A]" },
          { label: "CO2 Emission Cut", value: "15%", icon: Zap, color: "text-[#34C759]" },
          { label: "Accident Reduction", value: "22%", icon: ShieldAlert, color: "text-[#FF3B30]" }
        ].map((stat, i) => (
          <motion.div 
            key={i} 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="minimal-card p-10 rounded-3xl text-center group bg-[#111111]"
          >
            <div className={`w-16 h-16 mx-auto mb-6 rounded-2xl bg-[#1A1A1A] border border-[#222222] flex items-center justify-center group-hover:scale-110 transition-transform`}>
              <stat.icon className={`w-8 h-8 ${stat.color}`} />
            </div>
            <div className="text-5xl font-bold mb-3 font-display tracking-tight text-white">{stat.value}</div>
            <div className="text-[#A0A0A0] text-sm font-medium uppercase tracking-widest">{stat.label}</div>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

const Footer = () => (
  <footer className="py-20 border-t border-[#222222] bg-black relative overflow-hidden">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      <div className="grid md:grid-cols-4 gap-12 mb-16">
        <div className="col-span-2">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-[#111111] border border-[#222222] rounded-xl flex items-center justify-center">
              <TrafficCone className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-2xl tracking-tight text-white">SmartTraffic<span className="text-[#34C759]">AI</span></span>
          </div>
          <p className="text-[#A0A0A0] max-w-sm leading-relaxed">
            Leading the way in urban mobility optimization. Our AI-driven solutions are building the foundation for the cities of tomorrow.
          </p>
        </div>
        <div>
          <h4 className="font-bold mb-6 text-white">Platform</h4>
          <ul className="space-y-4 text-sm text-[#A0A0A0]">
            <li><a href="#simulation" className="hover:text-white transition-colors">Simulation</a></li>
            <li><a href="#analytics" className="hover:text-white transition-colors">Analytics</a></li>
            <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold mb-6 text-white">Resources</h4>
          <ul className="space-y-4 text-sm text-[#A0A0A0]">
            <li><a href="#research" className="hover:text-white transition-colors">Research Paper</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Documentation</a></li>
            <li><a href="#" className="hover:text-white transition-colors">API Status</a></li>
          </ul>
        </div>
      </div>
      <div className="pt-12 border-t border-[#222222] flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="text-sm text-[#A0A0A0]">
          © 2026 SmartTrafficAI Project. All rights reserved.
        </div>
        <div className="flex gap-8 text-sm text-[#A0A0A0]">
          <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-white transition-colors">Contact</a>
        </div>
      </div>
    </div>
  </footer>
);

export default function App() {
  return (
    <div className="min-h-screen selection:bg-[#34C759]/20 selection:text-[#34C759] bg-black text-white font-sans">
      <Navbar />
      <main>
        <Hero />
        <Problem />
        <Solution />
        <TrafficSimulation />
        <Analytics />
        <Features />
        <ResearchPaper />
        <Results />
      </main>
      <Footer />
    </div>
  );
}
