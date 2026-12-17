import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, MailCheck, ShieldCheck } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();
  const submit = async (event) => {
    event.preventDefault(); setBusy(true);
    try { await api.post("/auth/password/forgot", { email }); setSent(true); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusy(false); }
  };
  return <main className="auth-page"><div className="utility-card"><span className="auth-utility-icon"><MailCheck size={24} /></span><span className="eyebrow">ACCOUNT RECOVERY</span><h1>{sent ? "Check your inbox." : "Let's get you back in."}</h1><p>{sent ? "If an account exists for that email, a secure password reset link is on its way." : "Enter the email address you use for RoomOnRent. We'll send you a secure reset link."}</p>
    {!sent && <form className="auth-form" onSubmit={submit}><label className="form-field"><span>Email address</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><button className="button button-primary auth-submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"} <ArrowRight size={17} /></button></form>}
    <Link to="/login" className="auth-back"><ArrowLeft size={15} /> Back to sign in</Link></div></main>;
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();
  const submit = async (event) => {
    event.preventDefault(); setBusy(true);
    try { await api.post("/auth/password/reset", { token: params.get("token"), password }); setDone(true); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusy(false); }
  };
  return <main className="auth-page"><div className="utility-card"><span className="auth-utility-icon"><ShieldCheck size={24} /></span><span className="eyebrow">A NEW START</span><h1>{done ? "Password updated." : "Choose a new password."}</h1>
    {done ? <p>Your password is ready. Sign in with your new details.</p> : <form className="auth-form" onSubmit={submit}><label className="form-field"><span>New password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength="10" /></label><button className="button button-primary auth-submit" disabled={busy}>{busy ? "Saving…" : "Update password"} <ArrowRight size={17} /></button></form>}
    <Link to="/login" className="auth-back"><ArrowLeft size={15} /> Back to sign in</Link></div></main>;
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const [state, setState] = useState("verifying");
  const { showToast } = useToast();
  useEffect(() => {
    api.post("/auth/email/verify", { token: params.get("token") }).then(() => setState("verified"))
      .catch((error) => { setState("error"); showToast(getErrorMessage(error), "error"); });
  }, [params, showToast]);
  return <main className="auth-page"><div className="utility-card"><span className="auth-utility-icon"><MailCheck size={24} /></span><span className="eyebrow">YOUR EMAIL ADDRESS</span><h1>{state === "verifying" ? "Checking your link…" : state === "verified" ? "You're all verified." : "That link didn't work."}</h1><p>{state === "verified" ? "Your email is verified — thanks for helping keep this community genuine." : state === "error" ? "The link may have expired. Request a new one from your account." : "One quick moment while we check."}</p><Link to="/dashboard" className="button button-primary">Go to dashboard <ArrowRight size={17} /></Link></div></main>;
}
