"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  BookOpen, 
  FileText, 
  CheckSquare, 
  UploadCloud, 
  Sparkles, 
  Settings, 
  Sun, 
  Moon, 
  Download, 
  Printer, 
  X, 
  CheckCircle, 
  AlertCircle, 
  Book,
  HelpCircle,
  ChevronRight,
  Search
} from "lucide-react";

interface KeyTerm {
  term: string;
  definition: string;
}

interface Chapter {
  title: string;
  content: string;
  keyTerms: KeyTerm[];
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

interface HandbookData {
  title: string;
  summary: string;
  chapters: Chapter[];
  quiz: QuizQuestion[];
}

export default function Home() {
  // Input State
  const [inputText, setInputText] = useState("");
  const [fileDragActive, setFileDragActive] = useState(false);
  const [fileName, setFileName] = useState("");
  
  // Settings & Theme
  const [customApiKey, setCustomApiKey] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [theme, setTheme] = useState("dark");
  
  // App State
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [handbook, setHandbook] = useState<HandbookData | null>(null);
  const [activeTab, setActiveTab] = useState<"handbook" | "glossary" | "quiz">("handbook");
  
  // Glossary Search
  const [searchTerm, setSearchTerm] = useState("");
  
  // Quiz State
  const [quizAnswers, setQuizAnswers] = useState<{ [key: number]: number }>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  
  // PDF Download State
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);
  
  // Ref for PDF Capture
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load Saved Settings on Mount
  useEffect(() => {
    const savedApiKey = localStorage.getItem("gemini_api_key");
    if (savedApiKey) setCustomApiKey(savedApiKey);
    
    const savedTheme = localStorage.getItem("app_theme") || "dark";
    setTheme(savedTheme);
    document.documentElement.setAttribute("data-theme", savedTheme);
  }, []);

  // Theme Toggle
  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("app_theme", newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
  };

  // Save API Key
  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("gemini_api_key", customApiKey);
    setIsSettingsOpen(false);
  };

  // Drag and Drop Handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setFileDragActive(true);
    } else if (e.type === "dragleave") {
      setFileDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFileDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (extension !== "md" && extension !== "txt") {
      setErrorMsg("Please upload only Markdown (.md) or Text (.txt) files.");
      return;
    }
    setErrorMsg("");
    setFileName(file.name);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setInputText(e.target.result as string);
      }
    };
    reader.readAsText(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Submit to Generate Handbook
  const generateHandbook = async () => {
    if (!inputText.trim()) {
      setErrorMsg("Please paste some study notes or upload a Markdown file first.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");
    setHandbook(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setActiveTab("handbook");
    
    const steps = [
      "Reading notes...",
      "Connecting to Gemini API...",
      "Analyzing core concepts...",
      "Structuring handbook chapters...",
      "Creating glossary and practice quiz...",
      "Finalizing study handbook..."
    ];

    let currentStep = 0;
    setLoadingStep(steps[currentStep]);
    
    const interval = setInterval(() => {
      if (currentStep < steps.length - 1) {
        currentStep++;
        setLoadingStep(steps[currentStep]);
      }
    }, 2500);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: inputText,
          apiKey: customApiKey,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Generation failed. Please check your inputs.");
      }

      setHandbook(result.data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      clearInterval(interval);
      setIsLoading(false);
    }
  };

  // Helper to format bold text: returns React nodes safely
  const formatBoldText = (text: string) => {
    if (!text) return "";
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={index}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  // Handle Quiz Selection
  const handleQuizAnswer = (qIndex: number, optIndex: number) => {
    if (quizSubmitted) return;
    setQuizAnswers(prev => ({
      ...prev,
      [qIndex]: optIndex
    }));
  };

  // Quiz Score Calculations
  const calculateScore = () => {
    if (!handbook) return 0;
    let score = 0;
    handbook.quiz.forEach((q, idx) => {
      if (quizAnswers[idx] === q.correctOptionIndex) {
        score++;
      }
    });
    return score;
  };

  // Export to PDF methods
  const handleNativePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!handbook) return;
    setIsPdfGenerating(true);

    try {
      const { jsPDF } = await import("jspdf");
      const html2canvas = (await import("html2canvas")).default;
      
      const element = document.getElementById("handbook-export-content");
      if (!element) return;

      // Create a temporary overlay clone tailored for PDF rendering
      // to ensure correct styling without margins issues
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: theme === "dark" ? "#0f172a" : "#ffffff"
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      // Calculate scaled height
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 0;

      // Add image pages
      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      pdf.save(`${handbook.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-handbook.pdf`);
    } catch (err) {
      console.error(err);
      alert("Failed to export PDF file. Please try the print-to-pdf option.");
    } finally {
      setIsPdfGenerating(false);
    }
  };

  // Get all key terms for the search filter
  const getAllKeyTerms = (): KeyTerm[] => {
    if (!handbook) return [];
    const termsMap = new Map<string, string>();
    handbook.chapters.forEach(ch => {
      ch.keyTerms.forEach(t => {
        termsMap.set(t.term.toLowerCase(), t.definition);
      });
    });
    
    return Array.from(termsMap.entries()).map(([term, definition]) => ({
      // Capitalize first letters for visual consistency
      term: term.charAt(0).toUpperCase() + term.slice(1),
      definition
    }));
  };

  const filteredTerms = getAllKeyTerms().filter(t => 
    t.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.definition.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="logo-section">
          <div className="logo-icon">H</div>
          <span className="logo-title">Study Handbook AI</span>
        </div>
        
        <div className="header-actions">
          <button 
            className="btn btn-secondary btn-icon" 
            onClick={toggleTheme} 
            title="Toggle Light/Dark Theme"
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          
          <button 
            className="btn btn-secondary" 
            onClick={() => setIsSettingsOpen(true)}
            title="Configure Gemini API Settings"
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </div>
      </header>

      {/* Main App Dashboard */}
      <main className="app-main">
        {/* Left Panel: Inputs */}
        <section className="input-panel">
          <div className="card">
            <h2 className="card-title">
              <UploadCloud size={20} className="dropzone-icon" />
              <span>Upload Notes</span>
            </h2>
            
            <div 
              className={`dropzone ${fileDragActive ? "active" : ""}`}
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={triggerFileInput}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange}
                accept=".md,.txt" 
                style={{ display: "none" }} 
              />
              <UploadCloud size={32} className="dropzone-icon" />
              <p className="dropzone-text">
                {fileName ? `File: ${fileName}` : "Drag & drop your file here"}
              </p>
              <p className="dropzone-subtext">Supports Markdown (.md) or Text (.txt)</p>
            </div>
          </div>

          <div className="card" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <h2 className="card-title">
              <FileText size={20} className="dropzone-icon" />
              <span>Paste Raw Notes</span>
            </h2>
            
            <textarea
              className="textarea"
              style={{ flex: 1, minHeight: "150px" }}
              placeholder="Paste your syllabus, textbook chapters, raw lecture notes, or study guide here..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
          </div>

          {errorMsg && (
            <div className="card" style={{ backgroundColor: "var(--error-bg)", borderColor: "var(--error)" }}>
              <div style={{ display: "flex", gap: "0.5rem", color: "var(--error)", fontSize: "0.875rem", fontWeight: 500 }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{errorMsg}</span>
              </div>
            </div>
          )}

          <button 
            className="btn btn-accent" 
            onClick={generateHandbook}
            disabled={isLoading || !inputText.trim()}
            style={{ width: "100%", padding: "0.85rem", fontSize: "1rem" }}
          >
            <Sparkles size={18} />
            <span>Generate Study Handbook</span>
          </button>
        </section>

        {/* Right Panel: Preview/Output */}
        <section className="preview-panel">
          {isLoading ? (
            <div className="empty-state">
              <div className="spinner" />
              <h3 style={{ marginTop: "1rem", fontWeight: 700 }}>Generating Your Study Handbook</h3>
              <p style={{ color: "#64748b", fontSize: "0.875rem", marginTop: "0.25rem" }}>{loadingStep}</p>
            </div>
          ) : handbook ? (
            <div className="preview-container">
              {/* Toolbar Controls */}
              <div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem 1.5rem" }}>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button 
                    className={`tab-btn ${activeTab === "handbook" ? "active" : ""}`}
                    onClick={() => setActiveTab("handbook")}
                  >
                    <BookOpen size={16} style={{ verticalAlign: "middle", marginRight: "4px" }} />
                    Handbook
                  </button>
                  <button 
                    className={`tab-btn ${activeTab === "glossary" ? "active" : ""}`}
                    onClick={() => setActiveTab("glossary")}
                  >
                    <Book size={16} style={{ verticalAlign: "middle", marginRight: "4px" }} />
                    Glossary ({getAllKeyTerms().length})
                  </button>
                  <button 
                    className={`tab-btn ${activeTab === "quiz" ? "active" : ""}`}
                    onClick={() => setActiveTab("quiz")}
                  >
                    <CheckSquare size={16} style={{ verticalAlign: "middle", marginRight: "4px" }} />
                    Quiz (5 Qs)
                  </button>
                </div>
                
                <div className="action-buttons" style={{ display: "flex", gap: "0.5rem" }}>
                  <button 
                    className="btn btn-secondary" 
                    onClick={handleNativePrint}
                    title="Open print view or save as native vector PDF"
                  >
                    <Printer size={16} />
                    <span>Print PDF</span>
                  </button>
                  
                  <button 
                    className="btn btn-primary" 
                    onClick={handleDownloadPdf}
                    disabled={isPdfGenerating}
                    title="Render and download handbook directly as PDF"
                  >
                    {isPdfGenerating ? (
                      <span className="spinner" style={{ width: "16px", height: "16px", borderWidth: "2px" }} />
                    ) : (
                      <Download size={16} />
                    )}
                    <span>{isPdfGenerating ? "Generating..." : "Download PDF"}</span>
                  </button>
                </div>
              </div>

              {/* Printable Handbook Export Content Container */}
              <div id="handbook-export-content" className="card" style={{ padding: "2rem" }}>
                {activeTab === "handbook" && (
                  <div className="handbook-body">
                    <h1 className="handbook-title">{handbook.title}</h1>
                    
                    <div className="summary-box">
                      <h3 className="summary-title">
                        <Sparkles size={18} style={{ color: "var(--primary)" }} />
                        Executive Summary
                      </h3>
                      <p>{handbook.summary}</p>
                    </div>

                    <div className="section-divider" />

                    <div className="chapter-container">
                      {handbook.chapters.map((ch, idx) => (
                        <div key={idx} className="chapter-card">
                          <h2 className="chapter-title">Chapter {idx + 1}: {ch.title}</h2>
                          <p className="chapter-content">
                            {formatBoldText(ch.content)}
                          </p>
                          
                          {ch.keyTerms.length > 0 && (
                            <div style={{ marginTop: "1rem" }}>
                              <h4 style={{ fontSize: "0.85rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#64748b", marginBottom: "0.5rem" }}>
                                Chapter Key Terms
                              </h4>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                                {ch.keyTerms.map((t, tIdx) => (
                                  <span 
                                    key={tIdx} 
                                    style={{ fontSize: "0.75rem", backgroundColor: "var(--primary-light)", color: "var(--primary)", padding: "0.25rem 0.5rem", borderRadius: "0.25rem", fontWeight: 600 }}
                                    title={t.definition}
                                  >
                                    {t.term}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === "glossary" && (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }} className="action-buttons">
                      <h2 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Key Terms Glossary</h2>
                      
                      <div style={{ position: "relative", width: "220px" }}>
                        <Search size={16} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
                        <input 
                          type="text" 
                          className="input" 
                          placeholder="Search glossary..." 
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          style={{ paddingLeft: "32px", fontSize: "0.85rem" }}
                        />
                      </div>
                    </div>

                    {filteredTerms.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
                        No terms match your search.
                      </div>
                    ) : (
                      <div className="glossary-grid">
                        {filteredTerms.map((t, idx) => (
                          <div key={idx} className="glossary-card">
                            <div className="glossary-term">{t.term}</div>
                            <div className="glossary-definition">{t.definition}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "quiz" && (
                  <div className="quiz-container">
                    <h2 style={{ fontSize: "1.25rem", fontWeight: 700 }} className="action-buttons">Practice Quiz</h2>
                    <p style={{ color: "#64748b", fontSize: "0.875rem", marginBottom: "1rem" }} className="action-buttons">
                      Test your understanding of the handbook. Select an answer for each question and submit.
                    </p>

                    {handbook.quiz.map((q, qIdx) => {
                      const isCorrect = quizAnswers[qIdx] === q.correctOptionIndex;
                      const hasAnswered = quizAnswers[qIdx] !== undefined;
                      
                      return (
                        <div key={qIdx} className="quiz-card">
                          <h3 className="quiz-question">
                            Question {qIdx + 1}: {q.question}
                          </h3>
                          
                          <div className="quiz-options">
                            {q.options.map((opt, oIdx) => {
                              const isSelected = quizAnswers[qIdx] === oIdx;
                              const isOptionCorrect = oIdx === q.correctOptionIndex;
                              
                              let optionClass = "";
                              if (quizSubmitted) {
                                if (isSelected) {
                                  optionClass = isCorrect ? "correct" : "incorrect";
                                } else if (isOptionCorrect) {
                                  optionClass = "correct";
                                }
                              } else if (isSelected) {
                                optionClass = "selected";
                              }

                              return (
                                <div 
                                  key={oIdx}
                                  onClick={() => handleQuizAnswer(qIdx, oIdx)}
                                  className={`quiz-option ${optionClass} ${quizSubmitted ? "disabled" : ""}`}
                                >
                                  <span style={{ fontWeight: 700, marginRight: "0.5rem" }}>
                                    {String.fromCharCode(65 + oIdx)}.
                                  </span>
                                  <span>{opt}</span>
                                </div>
                              );
                            })}
                          </div>

                          {quizSubmitted && hasAnswered && (
                            <div className={`quiz-explanation ${theme === "print" ? "show-always" : ""}`}>
                              <div style={{ display: "flex", gap: "0.35rem", alignItems: "center", marginBottom: "0.25rem", fontWeight: 700, color: isCorrect ? "var(--success)" : "var(--error)" }}>
                                {isCorrect ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
                                <span>{isCorrect ? "Correct!" : "Incorrect"}</span>
                              </div>
                              <p>{q.explanation}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem" }} className="action-buttons">
                      {!quizSubmitted ? (
                        <button 
                          className="btn btn-primary"
                          onClick={() => setQuizSubmitted(true)}
                          disabled={Object.keys(quizAnswers).length < 5}
                          style={{ marginLeft: "auto" }}
                        >
                          Check Quiz Answers
                        </button>
                      ) : (
                        <div className="quiz-score-summary" style={{ width: "100%" }}>
                          <span style={{ fontWeight: 600 }}>
                            Quiz Score: {calculateScore()} / 5 ({Math.round((calculateScore() / 5) * 100)}%)
                          </span>
                          <button 
                            className="btn btn-secondary"
                            onClick={() => {
                              setQuizAnswers({});
                              setQuizSubmitted(false);
                            }}
                          >
                            Retake Quiz
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <BookOpen size={48} className="empty-state-icon" />
              <h3>Your Study Handbook Will Appear Here</h3>
              <p style={{ maxWidth: "400px", fontSize: "0.875rem", marginTop: "0.5rem" }}>
                Upload a markdown file or paste your raw text notes on the left, then click generate.
              </p>
            </div>
          )}
        </section>
      </main>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Gemini API Settings</h3>
              <button className="modal-close" onClick={() => setIsSettingsOpen(false)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSaveApiKey} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <p style={{ fontSize: "0.85rem", color: "#64748b", lineHeight: 1.4 }}>
                Enter your Gemini API Key. This key is saved locally in your browser's <code style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", background: "var(--sidebar-bg)", padding: "2px 4px", borderRadius: "3px" }}>localStorage</code> and is only sent to the local Route Handler.
              </p>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>Gemini API Key</label>
                <input 
                  type="password" 
                  className="input" 
                  placeholder="AIzaSy..." 
                  value={customApiKey}
                  onChange={(e) => setCustomApiKey(e.target.value)}
                />
              </div>
              
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.5rem" }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setIsSettingsOpen(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                >
                  Save Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
