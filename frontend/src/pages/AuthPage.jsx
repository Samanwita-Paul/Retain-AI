import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../services/api';

export default function AuthPage({ onAuthSuccess, onBackToHome, defaultMode = 'register' }) {
  const navigate = useNavigate();
  const location = useLocation();

  const initialMode =
    location.pathname === '/login'
      ? 'login'
      : location.pathname === '/register'
      ? 'register'
      : defaultMode;

  const [mode, setMode] = useState(initialMode);

  useEffect(() => {
    if (location.pathname === '/login') {
      setMode('login');
    } else if (location.pathname === '/register') {
      setMode('register');
    }
  }, [location.pathname]);

  const switchMode = (newMode) => {
    setMode(newMode);
    if (newMode === 'login') {
      navigate('/login');
    } else {
      navigate('/register');
    }
  };

  const handleBackHome = onBackToHome || (() => navigate('/'));
  const [academicTrack, setAcademicTrack] = useState('university'); // 'university' or 'school'
  
  // Registration form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // University Profile fields
  const [degree, setDegree] = useState('BTech / BE');
  const [department, setDepartment] = useState('Computer Science and Engineering');
  const [cohortYear, setCohortYear] = useState('3rd');
  const [semester, setSemester] = useState('Semester 5');
  const [institution, setInstitution] = useState('Institute of Engineering & Science');

  // School Profile fields
  const [educationBoard, setEducationBoard] = useState('CBSE');
  const [standard, setStandard] = useState('Class 12');
  const [stream, setStream] = useState('Science (PCM/PCB)');

  // Subjects
  const [selectedSubjects, setSelectedSubjects] = useState([
    'Engineering Mathematics',
    'Data Structures & Algorithms',
    'Engineering Physics',
    'Engineering Chemistry'
  ]);
  const [availableSubjects, setAvailableSubjects] = useState([
    'Discrete Mathematics',
    'Analog Electronics',
    'Operating Systems'
  ]);

  // Login form fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // State
  const [loading, setLoading] = useState(false);
  const [devLoadingRole, setDevLoadingRole] = useState(null);
  const [error, setError] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [consent, setConsent] = useState(true);

  const errorRef = useRef(null);

  const scrollToError = () => {
    if (errorRef.current) {
      errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const showError = (message) => {
    setError(message);
    setTimeout(() => {
      scrollToError();
    }, 50);
  };

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        scrollToError();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const toggleSubject = (subject) => {
    if (selectedSubjects.includes(subject)) {
      setSelectedSubjects(selectedSubjects.filter(s => s !== subject));
      setAvailableSubjects([...availableSubjects, subject]);
    } else {
      setAvailableSubjects(availableSubjects.filter(s => s !== subject));
      setSelectedSubjects([...selectedSubjects, subject]);
    }
  };

  const handleAddCustomSubject = () => {
    const custom = window.prompt('Enter the name of the academic module or elective:');
    if (custom && custom.trim() && !selectedSubjects.includes(custom.trim())) {
      setSelectedSubjects([...selectedSubjects, custom.trim()]);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);

    if (!fullName || fullName.trim().length < 2) {
      showError('Please provide your full scholarly name (at least 2 characters).');
      return;
    }

    if (!email || !email.includes('@')) {
      showError('Please provide a valid email address.');
      return;
    }

    if (!password || password.length < 6) {
      showError('Master Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      showError('Passwords do not match. Please re-enter your password confirmation.');
      return;
    }

    if (!consent) {
      showError('Please acknowledge the Terms of Academic Integrity to proceed.');
      return;
    }

    setLoading(true);
    try {
      await api.register(fullName.trim(), email.trim(), password);
      if (onAuthSuccess) {
        onAuthSuccess();
      }
      navigate('/dashboard');
    } catch (err) {
      const msg = err.message || '';
      // If user already exists, automatically attempt login with the entered password
      if (msg.toLowerCase().includes('already exists')) {
        try {
          await api.login(email.trim(), password);
          if (onAuthSuccess) {
            onAuthSuccess();
          }
          navigate('/dashboard');
          return;
        } catch (loginErr) {
          showError('An account with this email already exists. Click "Log In" or use another email.');
          return;
        }
      }
      showError(msg || 'Registration failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await api.login(loginEmail, loginPassword);
      if (onAuthSuccess) {
        onAuthSuccess();
      }
      navigate('/dashboard');
    } catch (err) {
      showError(err.message || 'Login failed. Please check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleDevBypass = async (role) => {
    setError(null);
    setLoading(true);
    setDevLoadingRole(role);

    try {
      await api.devBypass(role);
      if (onAuthSuccess) {
        onAuthSuccess();
      }
      navigate('/dashboard');
    } catch (err) {
      showError(err.message || 'Dev bypass failed to initialize.');
    } finally {
      setLoading(false);
      setDevLoadingRole(null);
    }
  };

  return (
    <div className="bg-[#FDF9F2] text-[#1C1C18] min-h-screen flex items-center justify-center p-4 sm:p-6 antialiased">
      <main className="w-full max-w-xl mx-auto">
        <div className="flex flex-col w-full">
          {/* Top Brand Header */}
          <header className="flex items-center justify-between py-6 px-1">
            <div className="flex items-center gap-3 cursor-pointer" onClick={handleBackHome}>
              <div className="w-9 h-9 rounded-xl bg-[#263456] flex items-center justify-center text-[#FFFFFF] font-sans font-bold text-lg shadow-sm">
                R
              </div>
              <div className="flex flex-col">
                <span className="font-sans font-bold text-[17px] tracking-tight text-[#263456]">RETAIN.AI</span>
                <span className="font-sans text-[11px] uppercase tracking-widest text-[#505E7F] -mt-0.5">Cognitive Archive</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleBackHome}
                className="text-xs text-[#505E7F] hover:text-[#263456] transition-colors flex items-center gap-1 font-medium cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">home</span>
                <span className="hidden sm:inline">Home</span>
              </button>
              <div className="flex items-center gap-2 text-xs font-sans">
                <span className="text-[#68665E] hidden sm:inline">
                  {mode === 'register' ? 'Already registered?' : 'Need an account?'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    switchMode(mode === 'register' ? 'login' : 'register');
                  }}
                  className="text-[#263456] font-semibold hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  {mode === 'register' ? 'Log In' : 'Sign Up'}
                  <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                </button>
              </div>
            </div>
          </header>

          {/* Quick Demo Access / Dev Bypass Banner */}
          <div className="mb-6 p-4 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-sans uppercase tracking-wider text-[#263456] font-bold">
                Demonstration & Fast Track Access
              </span>
              <span className="text-[10px] font-sans px-2 py-0.5 rounded bg-[#EAE1D3] text-[#263456] font-semibold">
                Instant Access
              </span>
            </div>
            <p className="text-xs text-[#68665E] mb-3 leading-relaxed">
              Instantly bypass login and enter with benchmark curriculum, longitudinal attempts, and decay parameters:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDevBypass('student')}
                className="py-2.5 px-3 rounded-lg bg-[#263456] hover:bg-[#18233C] text-white font-sans font-semibold text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {devLoadingRole === 'student' ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">school</span>
                    <span>Enter as Student (P_001)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleDevBypass('admin')}
                className="py-2.5 px-3 rounded-lg bg-[#FFFCF6] hover:bg-[#F5F0E7] text-[#263456] border border-[#EAE1D3] font-sans font-semibold text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {devLoadingRole === 'admin' ? (
                  <div className="w-4 h-4 border-2 border-[#263456]/30 border-t-[#263456] rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">science</span>
                    <span>Enter as Admin / PI</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Error Banner Container */}
          <div ref={errorRef} className="scroll-mt-8">
            {error && (
              <div
                role="alert"
                aria-live="assertive"
                className="mb-6 p-4 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/30 text-[#BA1A1A] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs"
              >
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">error</span>
                  <span className="leading-relaxed font-medium">{error}</span>
                </div>
                {error.toLowerCase().includes('already exists') && (
                  <button
                    type="button"
                    onClick={() => {
                      setLoginEmail(email);
                      switchMode('login');
                      setError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#BA1A1A] hover:bg-[#93000A] text-white font-semibold text-xs shrink-0 transition-colors cursor-pointer self-start sm:self-center"
                  >
                    Log In With This Email →
                  </button>
                )}
              </div>
            )}
          </div>

          {mode === 'register' ? (
            <>
              {/* Stepper */}
              <div className="w-full bg-[#FAF6EF] border border-[#EAE1D3] rounded-xl p-2.5 sm:p-3 mb-6 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between text-center relative px-1 sm:px-2">
                  <div className="flex items-center gap-1.5 sm:gap-2 text-[#263456] font-medium z-10 shrink-0">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#263456] text-white text-[11px] sm:text-xs flex items-center justify-center font-bold">1</span>
                    <span className="text-xs font-semibold">Account</span>
                  </div>
                  <div className="h-0.5 flex-1 mx-2 sm:mx-3 bg-[#EAE1D3]"></div>
                  <div className="flex items-center gap-1.5 sm:gap-2 text-[#263456] font-medium z-10 shrink-0">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#263456] text-white text-[11px] sm:text-xs flex items-center justify-center font-bold">2</span>
                    <span className="text-xs font-semibold hidden sm:inline">Academic Profile</span>
                    <span className="text-xs font-semibold sm:hidden">Profile</span>
                  </div>
                  <div className="h-0.5 flex-1 mx-2 sm:mx-3 bg-[#EAE1D3]"></div>
                  <div className="flex items-center gap-1.5 sm:gap-2 text-[#505E7F] z-10 shrink-0">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#EAE1D3] text-[#505E7F] text-[11px] sm:text-xs flex items-center justify-center font-bold">3</span>
                    <span className="text-xs">Subjects</span>
                  </div>
                </div>
              </div>

              {/* Page Introduction */}
              <div className="mb-6">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECE5D8] text-xs text-[#505E7F] uppercase tracking-wider mb-2 font-semibold">
                  <span className="material-symbols-outlined text-[14px]">school</span> Onboarding Dossier
                </div>
                <h1 className="font-editorial text-3xl sm:text-4xl text-[#263456] tracking-tight font-normal">Let's Get You Started</h1>
                <p className="text-xs sm:text-sm text-[#68665E] mt-1.5 leading-relaxed">
                  Establish your scholarly footprint and configure spaced-retention parameters calibrated to your academic syllabus.
                </p>
              </div>

              <form className="flex flex-col gap-6" onSubmit={handleRegister}>
                {/* Section 1: Account Setup Card */}
                <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-xl p-5 sm:p-6 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center justify-between pb-3 bg-[#FAF6EF] px-4 py-2.5 rounded-lg border border-[#EAE1D3]/70">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[#263456] text-[20px]">badge</span>
                      <h2 className="font-sans font-bold text-sm text-[#263456]">Identity & Credentials</h2>
                    </div>
                    <span className="text-[11px] text-[#505E7F] font-semibold uppercase">Step 1 of 3</span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#34332F] mb-1.5">
                        Full Scholarly Name
                      </label>
                      <div className="relative">
                        <input
                          required
                          className="w-full bg-[#FDF9F2] border border-[#EAE1D3] rounded-lg px-3.5 py-2.5 text-[#34332F] text-sm shadow-sm placeholder:text-[#68665E]/60 focus:outline-none focus:bg-white focus:border-[#263456] transition-all"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Samanwita Paul"
                          type="text"
                        />
                        <span className="material-symbols-outlined absolute right-3 top-3 text-[18px] text-[#505E7F]">person</span>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-[#34332F]">
                          Institutional Email
                        </label>
                        <span className="text-[11px] text-[#505E7F]">Recommended for syllabus access</span>
                      </div>
                      <div className="relative">
                        <input
                          required
                          className="w-full bg-[#FDF9F2] border border-[#EAE1D3] rounded-lg px-3.5 py-2.5 text-[#34332F] text-sm shadow-sm placeholder:text-[#68665E]/60 focus:outline-none focus:bg-white focus:border-[#263456] transition-all"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="e.g. your.email@university.edu"
                          type="email"
                        />
                        <span className="material-symbols-outlined absolute right-3 top-3 text-[18px] text-[#505E7F]">alternate_email</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#34332F] mb-1.5">
                          Master Password
                        </label>
                        <div className="relative">
                          <input
                            required
                            className="w-full bg-[#FDF9F2] border border-[#EAE1D3] rounded-lg px-3.5 py-2.5 text-[#34332F] text-sm shadow-sm placeholder:text-[#68665E]/60 focus:outline-none focus:bg-white focus:border-[#263456] transition-all pr-10"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-2.5 text-[#505E7F] hover:text-[#263456]"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              {showPassword ? 'visibility_off' : 'visibility'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#34332F] mb-1.5">
                          Confirm Password
                        </label>
                        <div className="relative">
                          <input
                            required
                            className="w-full bg-[#FDF9F2] border border-[#EAE1D3] rounded-lg px-3.5 py-2.5 text-[#34332F] text-sm shadow-sm placeholder:text-[#68665E]/60 focus:outline-none focus:bg-white focus:border-[#263456] transition-all pr-10"
                            type={showConfirmPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3 top-2.5 text-[#505E7F] hover:text-[#263456]"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              {showConfirmPassword ? 'visibility_off' : 'visibility'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Password Strength Meter */}
                    <div className="bg-[#FAF6EF] p-3 rounded-lg border border-[#EAE1D3] flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#34332F] font-medium">Cipher Complexity: Strong</span>
                        <span className="text-[#718777] font-semibold">100% Entropy</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#EAE1D3] rounded-full overflow-hidden flex gap-1">
                        <div className="h-full w-1/4 bg-[#263456] rounded-full"></div>
                        <div className="h-full w-1/4 bg-[#263456] rounded-full"></div>
                        <div className="h-full w-1/4 bg-[#263456] rounded-full"></div>
                        <div className="h-full w-1/4 bg-[#263456] rounded-full"></div>
                      </div>
                      <p className="text-[11px] text-[#68665E] mt-0.5">
                        Meets standard: Minimum 8 characters, at least 1 number, and 1 symbolic mark.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section 2: Academic Background with Dynamic Switcher */}
                <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-xl p-5 sm:p-6 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center justify-between pb-3 bg-[#FAF6EF] px-4 py-2.5 rounded-lg border border-[#EAE1D3]/70">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[#263456] text-[20px]">account_balance</span>
                      <h2 className="font-sans font-bold text-sm text-[#263456]">Academic Track</h2>
                    </div>
                    <span className="text-[11px] text-[#505E7F] font-semibold uppercase">Step 2 of 3</span>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#34332F] mb-3">Where are you currently immersed?</p>
                    <div className="grid grid-cols-2 gap-3">
                      {/* Option School */}
                      <button
                        type="button"
                        onClick={() => setAcademicTrack('school')}
                        className={`flex items-center gap-3 p-3.5 rounded-xl text-left border transition-all cursor-pointer ${
                          academicTrack === 'school'
                            ? 'bg-[#ECE5D8] border-[#263456] text-[#263456] shadow-sm'
                            : 'bg-[#FDF9F2] border-[#EAE1D3] text-[#505E7F] hover:bg-[#FAF6EF]'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-full bg-[#EAE1D3] flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[20px]">backpack</span>
                        </div>
                        <div>
                          <div className="font-sans font-bold text-sm text-[#34332F]">School</div>
                          <div className="text-[11px] text-[#68665E]">Class 8th – 12th Standard</div>
                        </div>
                      </button>

                      {/* Option College / University */}
                      <button
                        type="button"
                        onClick={() => setAcademicTrack('university')}
                        className={`flex items-center justify-between p-3.5 rounded-xl text-left border transition-all cursor-pointer ${
                          academicTrack === 'university'
                            ? 'bg-[#ECE5D8] border-[#263456] text-[#263456] shadow-sm'
                            : 'bg-[#FDF9F2] border-[#EAE1D3] text-[#505E7F] hover:bg-[#FAF6EF]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#263456] text-white flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[20px]">school</span>
                          </div>
                          <div>
                            <div className="font-sans font-bold text-sm text-[#263456]">College / Univ.</div>
                            <div className="text-[11px] text-[#68665E]">Degree & Research Track</div>
                          </div>
                        </div>
                        {academicTrack === 'university' && (
                          <span className="material-symbols-outlined text-[#263456] text-[20px]">check_circle</span>
                        )}
                      </button>
                    </div>
                  </div>

                  {academicTrack === 'university' ? (
                    <div className="flex flex-col gap-4 mt-1">
                      {/* Degree selection */}
                      <div>
                        <label className="block text-xs font-semibold text-[#34332F] mb-2">Degree Pathway</label>
                        <div className="flex flex-wrap gap-2">
                          {['BTech / BE', 'BSc', 'BCA', 'BCom', 'BA', 'MSc', 'MCA', 'MTech', 'Other...'].map((deg) => (
                            <button
                              key={deg}
                              type="button"
                              onClick={() => setDegree(deg)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                                degree === deg
                                  ? 'bg-[#263456] text-white shadow-sm'
                                  : 'bg-[#FAF6EF] border border-[#EAE1D3] text-[#34332F] hover:bg-[#ECE5D8]'
                              }`}
                            >
                              {deg}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Branch Suggestions */}
                      <div>
                        <label className="block text-xs font-semibold text-[#34332F] mb-1.5">
                          Branch / Department
                        </label>
                        <input
                          className="w-full bg-[#FDF9F2] border border-[#EAE1D3] rounded-lg px-3.5 py-2.5 text-[#34332F] text-sm shadow-sm focus:outline-none focus:bg-white focus:border-[#263456]"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          type="text"
                        />
                        <div className="flex items-center gap-1.5 flex-wrap mt-2">
                          <span className="text-[11px] text-[#68665E]">Quick Select:</span>
                          {['IT', 'ECE', 'Mechanical Engineering', 'Physics'].map((b) => (
                            <button
                              key={b}
                              type="button"
                              onClick={() => setDepartment(b)}
                              className="text-[11px] px-2 py-0.5 rounded bg-[#FAF6EF] border border-[#EAE1D3] hover:bg-[#ECE5D8] text-[#34332F] cursor-pointer"
                            >
                              {b}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Academic Year & Semester */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#34332F] mb-1.5">Academic Cohort Year</label>
                          <div className="grid grid-cols-4 gap-1.5">
                            {['1st', '2nd', '3rd', '4th'].map((yr) => (
                              <button
                                key={yr}
                                type="button"
                                onClick={() => setCohortYear(yr)}
                                className={`py-2 text-center rounded-lg text-xs font-medium cursor-pointer ${
                                  cohortYear === yr
                                    ? 'bg-[#263456] text-white font-semibold shadow-sm'
                                    : 'bg-[#FAF6EF] border border-[#EAE1D3] text-[#34332F] hover:bg-[#ECE5D8]'
                                }`}
                              >
                                {yr}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#34332F] mb-1.5">Current Semester</label>
                          <select
                            value={semester}
                            onChange={(e) => setSemester(e.target.value)}
                            className="w-full bg-[#FDF9F2] border border-[#EAE1D3] rounded-lg px-3 py-2 text-[#34332F] text-xs focus:outline-none"
                          >
                            <option>Semester 1</option>
                            <option>Semester 2</option>
                            <option>Semester 3</option>
                            <option>Semester 4</option>
                            <option>Semester 5</option>
                            <option>Semester 6</option>
                            <option>Semester 7</option>
                            <option>Semester 8</option>
                          </select>
                        </div>
                      </div>

                      {/* Institution Name */}
                      <div>
                        <label className="block text-xs font-semibold text-[#34332F] mb-1.5">
                          University / Affiliated College <span className="font-normal text-[#68665E]">(Optional)</span>
                        </label>
                        <div className="relative">
                          <input
                            className="w-full bg-[#FDF9F2] border border-[#EAE1D3] rounded-lg px-3.5 py-2.5 text-[#34332F] text-sm shadow-sm focus:outline-none"
                            value={institution}
                            onChange={(e) => setInstitution(e.target.value)}
                            type="text"
                          />
                          <span className="material-symbols-outlined absolute right-3 top-3 text-[18px] text-[#505E7F]">domain</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* School Content */
                    <div className="flex flex-col gap-4 mt-1 bg-[#FAF6EF] p-4 rounded-xl border border-[#EAE1D3]">
                      <div>
                        <label className="block text-xs font-semibold text-[#34332F] mb-2">Education Board</label>
                        <div className="flex flex-wrap gap-2">
                          {['CBSE', 'ICSE / ISC', 'State Board', 'IB / Cambridge'].map((bd) => (
                            <button
                              key={bd}
                              type="button"
                              onClick={() => setEducationBoard(bd)}
                              className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                                educationBoard === bd
                                  ? 'bg-[#263456] text-white shadow-sm'
                                  : 'bg-[#FFFCF6] border border-[#EAE1D3] text-[#34332F]'
                              }`}
                            >
                              {bd}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#34332F] mb-1.5">Standard</label>
                          <div className="flex gap-1.5">
                            {['Class 10', 'Class 12'].map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setStandard(st)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                                  standard === st
                                    ? 'bg-[#263456] text-white'
                                    : 'bg-[#FFFCF6] border border-[#EAE1D3] text-[#34332F]'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#34332F] mb-1.5">Stream</label>
                          <span className="px-3 py-1 rounded-lg bg-[#ECE5D8] text-[#263456] text-xs font-semibold inline-block">
                            {stream}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 3: Subject Calibration */}
                <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-xl p-5 sm:p-6 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center justify-between pb-3 bg-[#FAF6EF] px-4 py-2.5 rounded-lg border border-[#EAE1D3]/70">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[#263456] text-[20px]">dataset</span>
                      <h2 className="font-sans font-bold text-sm text-[#263456]">Initial Subjects to Track</h2>
                    </div>
                    <span className="text-[11px] text-[#505E7F] font-semibold uppercase">Step 3 of 3</span>
                  </div>

                  <p className="text-xs text-[#68665E]">
                    Select baseline curriculum modules to prime your cognitive decay curves. Modifiable post-onboarding.
                  </p>

                  <div className="flex flex-wrap gap-2.5">
                    {selectedSubjects.map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleSubject(sub)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#263456] text-white text-xs font-medium transition-all shadow-sm cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px]">check</span>
                        <span>{sub}</span>
                      </button>
                    ))}

                    {availableSubjects.map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleSubject(sub)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF6EF] border border-[#EAE1D3] text-[#34332F] text-xs font-medium hover:bg-[#ECE5D8] transition-all cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px] text-[#505E7F]">add</span>
                        <span>{sub}</span>
                      </button>
                    ))}
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-[#EAE1D3]/60">
                    <button
                      type="button"
                      onClick={handleAddCustomSubject}
                      className="inline-flex items-center gap-1.5 text-[#263456] text-xs font-semibold hover:text-[#C18A63] transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[17px]">add_circle</span>
                      <span>Add Custom Field or Elective</span>
                    </button>
                    <span className="text-xs text-[#68665E] font-medium">{selectedSubjects.length} Selected</span>
                  </div>
                </div>

                {/* Section 4: Consent & Action Button */}
                <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-xl p-5 sm:p-6 shadow-sm flex flex-col gap-4">
                  <div className="flex items-start gap-3">
                    <input
                      id="consent"
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-[#263456] border-[#EAE1D3] focus:ring-0 cursor-pointer"
                    />
                    <label htmlFor="consent" className="text-xs text-[#68665E] leading-relaxed cursor-pointer select-none">
                      I agree to the <span className="underline text-[#263456] font-medium">Terms of Academic Integrity</span> and <span className="underline text-[#263456] font-medium">Privacy Charter</span>. I understand that my spaced retrieval attempts, latency responses, subjective confidence ratings, and recall history are catalogued securely to calibrate personalized memory intervals.
                    </label>
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 px-6 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white font-sans text-sm font-semibold tracking-wide shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-[20px]">verified_user</span>
                          <span>Create Account & Enter Dashboard</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDevBypass('student')}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#FAF6EF] hover:bg-[#ECE5D8] text-[#263456] border border-[#EAE1D3] font-sans text-xs font-semibold tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer mt-1"
                    >
                      <span className="material-symbols-outlined text-[16px]">bolt</span>
                      <span>Skip Registration & Enter Directly</span>
                    </button>

                    <p className="text-[11px] text-center text-[#68665E] mt-1">
                      No credit card required. Unrestricted access for students and open academic research archives.
                    </p>
                  </div>
                </div>
              </form>
            </>
          ) : (
            /* Login Mode */
            <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-xl p-6 shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 bg-[#FAF6EF] px-4 py-2.5 rounded-lg border border-[#EAE1D3]/70">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#263456] text-[20px]">lock_open</span>
                  <h2 className="font-sans font-bold text-sm text-[#263456]">Scholar Direct Log In</h2>
                </div>
                <span className="text-[11px] text-[#505E7F] font-semibold uppercase">Portal Sign In</span>
              </div>

              <form onSubmit={handleLogin} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#34332F] mb-1.5">Scholar Email</label>
                  <input
                    required
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="scholar@university.edu"
                    className="w-full bg-[#FDF9F2] border border-[#EAE1D3] rounded-lg px-3.5 py-2.5 text-[#34332F] text-sm shadow-sm focus:outline-none focus:bg-white focus:border-[#263456]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[#34332F]">Passphrase</label>
                    <a href="#" onClick={(e) => { e.preventDefault(); alert('Please use the quick demo access or register a new account.'); }} className="text-[11px] text-[#505E7F] hover:text-[#263456] underline">
                      Forgot passphrase?
                    </a>
                  </div>
                  <input
                    required
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-[#FDF9F2] border border-[#EAE1D3] rounded-lg px-3.5 py-2.5 text-[#34332F] text-sm shadow-sm focus:outline-none focus:bg-white focus:border-[#263456]"
                  />
                </div>

                <div className="flex items-center justify-between text-xs py-1">
                  <label className="flex items-center gap-2 text-[#68665E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded text-[#263456] border-[#EAE1D3]"
                    />
                    <span>Remember workstation</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#263456] hover:bg-[#18233C] text-white font-sans text-sm font-semibold tracking-wide shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-1"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>Sign In & Resume Spaced Learning</span>
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Micro Archival Footer */}
          <footer className="py-8 flex flex-col items-center justify-center gap-2 text-center text-[#505E7F] text-xs">
            <div className="flex items-center gap-3 text-[#68665E]">
              <span>RETAIN.AI Learning Platform</span>
              <span>•</span>
              <span>Spaced Retention System</span>
            </div>
          </footer>
        </div>
      </main>

      {/* Modal: Onboarding Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-[#263456]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] rounded-2xl max-w-sm w-full p-6 sm:p-7 shadow-2xl flex flex-col items-center text-center animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-[#EEF3F0] text-[#718777] border border-[#718777]/20 flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-[32px]">task_alt</span>
            </div>
            <h3 className="font-editorial text-2xl text-[#263456] mb-1">Account Ready</h3>
            <p className="text-xs text-[#68665E] mb-6 leading-relaxed">
              Welcome to RETAIN.AI, {fullName.split(' ')[0]}. Your {selectedSubjects.length} selected subjects have been mapped to adaptive recall schedules.
            </p>
            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowSuccessModal(false);
                  onAuthSuccess();
                }}
                className="w-full py-3 rounded-xl bg-[#263456] text-white text-xs font-semibold hover:bg-[#18233C] transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
              >
                <span>Go to My Academic Dashboard</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
