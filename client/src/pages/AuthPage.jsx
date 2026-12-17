import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Mail, Phone, ShieldCheck, Sparkles } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function AuthPage({ signup = false }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("email");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const { signIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const path = signup ? "/auth/signup" : "/auth/login";
      const { data } = await api.post(path, signup ? { ...form, phone: form.phone || undefined } : { email: form.email, password: form.password });
      signIn(data.user);
      showToast(signup && !data.emailVerificationSent ? "Account created. Email verification needs SMTP configuration." : signup ? "Your account is ready. Welcome to RoomOnRent!" : "Welcome back!", signup && !data.emailVerificationSent ? "error" : "success");
      navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusy(false); }
  };
  const startOtp = async (event) => {
    event.preventDefault(); setBusy(true);
    try { await api.post("/auth/phone/start", { phone }); setOtpSent(true); showToast("A sign-in code was sent to your phone."); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusy(false); }
  };
  const verifyOtp = async (event) => {
    event.preventDefault(); setBusy(true);
    try {
      const { data } = await api.post("/auth/phone/verify", { phone, code: otp });
      signIn(data.user); showToast("You're signed in."); navigate("/dashboard", { replace: true });
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusy(false); }
  };

  return <main className="auth-page"><div className="auth-shell container"><div className="auth-story">
    <Link to="/" className="brand"><span className="brand-mark"><span /></span><span>room<span className="brand-accent">on</span>rent</span></Link>
    <div className="auth-story-copy"><span className="eyebrow">A FRESH START, MADE SIMPLE</span><h1>Good rooms.<br /><em>Good things ahead.</em></h1><p>Find a space that feels like you — and skip the brokerage on the way.</p>
      <div className="auth-story-card"><div className="auth-avatar-stack"><i>R</i><i>A</i><i>N</i></div><span><strong>Real people, real places.</strong><small>Find your community, one room at a time.</small></span><Sparkles size={18} /></div>
    </div><span className="auth-story-foot">GOOD ROOMS. GOOD PEOPLE.</span></div>
    <div className="auth-card"><div className="auth-mobile-brand"><Link to="/" className="brand"><span className="brand-mark"><span /></span><span>room<span className="brand-accent">on</span>rent</span></Link></div>
      <span className="eyebrow">{signup ? "YOUR NEXT CHAPTER STARTS HERE" : "IT'S GOOD TO SEE YOU AGAIN"}</span><h2>{signup ? "Make yourself at home." : "Welcome back."}</h2><p className="auth-intro">{signup ? "Create your account — the room you've been looking for is out there." : "Sign in to pick up right where you left off."}</p>
      {!signup && <div className="auth-tabs"><button type="button" className={mode === "email" ? "auth-tab-active" : ""} onClick={() => setMode("email")}><Mail size={15} /> Email</button><button type="button" className={mode === "phone" ? "auth-tab-active" : ""} onClick={() => setMode("phone")}><Phone size={15} /> Phone</button></div>}
      {mode === "phone" && !signup ? <form onSubmit={otpSent ? verifyOtp : startOtp} className="auth-form">
        <label className="form-field"><span>Phone number</span><input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required placeholder="+919876543210" pattern="\+[1-9]\d{7,14}" disabled={otpSent} /></label>
        {otpSent && <label className="form-field"><span>6-digit code</span><input value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" required placeholder="Enter your code" /></label>}
        <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Please wait…" : otpSent ? "Verify and sign in" : "Send sign-in code"} <ArrowRight size={17} /></button>
      </form> : <form onSubmit={submit} className="auth-form">
        {signup && <label className="form-field"><span>Your name</span><input value={form.name} onChange={update("name")} required minLength="2" maxLength="80" autoComplete="name" placeholder="How should we call you?" /></label>}
        <label className="form-field"><span>Email address</span><input type="email" value={form.email} onChange={update("email")} required autoComplete="email" placeholder="you@example.com" /></label>
        {signup && <label className="form-field"><span>Phone <small>optional</small></span><input type="tel" value={form.phone} onChange={update("phone")} placeholder="+919876543210" pattern="\+[1-9]\d{7,14}" /></label>}
        <label className="form-field"><span>Password</span><span className="password-wrap"><input type={showPassword ? "text" : "password"} value={form.password} onChange={update("password")} required minLength="10" autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? "At least 10 characters" : "Enter your password"} /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>{signup && <small className="form-hint">Use a number, uppercase, and lowercase letter.</small>}</label>
        {!signup && <div className="auth-utility"><span><ShieldCheck size={14} /> Private and secure</span><Link to="/forgot-password">Forgot password?</Link></div>}
        <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Please wait…" : signup ? "Create my account" : "Sign in"} <ArrowRight size={17} /></button>
      </form>}
      <p className="auth-switch">{signup ? "Already found us?" : "New to RoomOnRent?"} <Link to={signup ? "/login" : "/signup"}>{signup ? "Sign in" : "Create an account"}</Link></p>
      <Link to="/" className="auth-back"><ArrowLeft size={15} /> Back to exploring</Link>
    </div>
  </div></main>;
}
