import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Plus, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";

const initialForm = {
  title: "", description: "", rent: "", deposit: "", city: "", locality: "", address: "", landmark: "",
  roomType: "Private room", sharing: "Private", bedrooms: "1", bathrooms: "1", furnishing: "Semi-furnished",
  food: "Not included", genderPreference: "Any", contactPreference: "In-app", availableFrom: "", amenities: [], images: []
};
const amenityOptions = ["Wi-Fi", "Air conditioning", "Parking", "Washing machine", "Balcony", "Power backup", "Security", "Meals included"];
const steps = ["About the place", "Location", "Details & comfort", "Photos"];

export default function OwnerListingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingListing, setLoadingListing] = useState(Boolean(id));

  useEffect(() => {
    if (!id) return;
    api.get("/rooms/mine").then(({ data }) => {
      const room = data.rooms.find((item) => item._id === id);
      if (!room) {
        showToast("That listing isn't available in your account.", "error");
        navigate("/dashboard", { replace: true });
        return;
      }
      setForm({
        ...initialForm,
        title: room.title,
        description: room.description,
        rent: String(room.rent),
        deposit: String(room.deposit),
        city: room.location.city,
        locality: room.location.locality,
        address: room.location.address,
        landmark: room.location.landmark || "",
        roomType: room.roomType,
        sharing: room.sharing,
        bedrooms: String(room.bedrooms),
        bathrooms: String(room.bathrooms),
        furnishing: room.furnishing,
        food: room.food,
        genderPreference: room.genderPreference,
        contactPreference: room.contactPreference,
        availableFrom: new Date(room.availableFrom).toISOString().slice(0, 10),
        amenities: room.amenities || [],
        images: room.images || []
      });
    }).catch((error) => {
      showToast(getErrorMessage(error), "error");
      navigate("/dashboard", { replace: true });
    }).finally(() => setLoadingListing(false));
  }, [id, navigate, showToast]);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const toggleAmenity = (amenity) => setForm((current) => ({
    ...current,
    amenities: current.amenities.includes(amenity) ? current.amenities.filter((item) => item !== amenity) : [...current.amenities, amenity]
  }));
  const uploadImages = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    if (files.length + form.images.length > 8) return showToast("Choose up to 8 images.", "error");
    setUploading(true);
    try {
      const body = new FormData();
      files.forEach((file) => body.append("images", file));
      const { data } = await api.post("/uploads/images", body, { headers: { "Content-Type": "multipart/form-data" } });
      setForm((current) => ({ ...current, images: [...current.images, ...data.images] }));
      showToast(`${data.images.length} ${data.images.length === 1 ? "photo" : "photos"} added.`);
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setUploading(false); event.target.value = ""; }
  };
  const moveImage = (index, direction) => setForm((current) => {
    const images = [...current.images];
    const next = index + direction;
    if (next < 0 || next >= images.length) return current;
    [images[index], images[next]] = [images[next], images[index]];
    return { ...current, images };
  });
  const validateStep = () => {
    const fields = step === 0 ? ["title", "description", "rent", "deposit"] : step === 1 ? ["city", "locality", "address"] : step === 2 ? ["availableFrom"] : [];
    for (const key of fields) if (!form[key]) { showToast(`Please fill in ${key === "availableFrom" ? "an availability date" : key}.`, "error"); return false; }
    return true;
  };
  const submit = async () => {
    if (!validateStep()) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title, description: form.description, rent: Number(form.rent), deposit: Number(form.deposit),
        location: { city: form.city, locality: form.locality, address: form.address, landmark: form.landmark },
        roomType: form.roomType, sharing: form.sharing, bedrooms: Number(form.bedrooms), bathrooms: Number(form.bathrooms),
        furnishing: form.furnishing, food: form.food, genderPreference: form.genderPreference, availableFrom: form.availableFrom,
        amenities: form.amenities, images: form.images
      };
      payload.contactPreference = form.contactPreference;
      const { data } = id ? await api.patch(`/rooms/${id}`, payload) : await api.post("/rooms", payload);
      showToast(id ? "Your listing is updated." : "Your room is now listed.");
      navigate(id ? "/dashboard" : `/rooms/${data.room._id}`);
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setSaving(false); }
  };

  if (loadingListing) return <main className="page-content"><div className="container"><div className="dashboard-loading"><span className="spinner-border" role="status" /> Loading your listing…</div></div></main>;
  return <main className="page-content owner-form-page"><div className="container owner-form-container">
    <Link to="/dashboard" className="back-link"><ArrowLeft size={16} /> Back to your dashboard</Link>
    <div className="owner-form-heading"><span className="eyebrow">YOUR PLACE, YOUR PEOPLE</span><h1>{id ? "A fresh look for your listing." : "Let's find your room a person."}</h1><p>Share the details that help someone picture their next chapter here.</p></div>
    <div className="listing-wizard"><div className="wizard-progress"><div className="wizard-progress-bar" style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div><div className="wizard-steps">{steps.map((label, index) => <button key={label} type="button" className={index === step ? "wizard-step-current" : index < step ? "wizard-step-done" : ""} onClick={() => index < step && setStep(index)}><span>{index < step ? <Check size={14} /> : `0${index + 1}`}</span>{label}</button>)}</div>
      <div className="wizard-card">
        {step === 0 && <section><span className="eyebrow">STEP 01 · THE PLACE</span><h2>Tell us the little things.</h2><p>Help people imagine coming home here.</p><div className="wizard-field-grid"><label className="form-field full-span"><span>Listing title</span><input value={form.title} onChange={set("title")} required minLength="8" maxLength="120" placeholder="e.g. Sunlit room with a balcony in Indiranagar" /></label><label className="form-field full-span"><span>Describe your room</span><textarea rows="5" minLength="30" maxLength="5000" value={form.description} onChange={set("description")} placeholder="What makes this place feel like home? Add a few details people should know." /></label><label className="form-field"><span>Monthly rent (₹)</span><input type="number" min="1" value={form.rent} onChange={set("rent")} required placeholder="e.g. 18000" /></label><label className="form-field"><span>Security deposit (₹)</span><input type="number" min="0" value={form.deposit} onChange={set("deposit")} required placeholder="e.g. 36000" /></label></div></section>}
        {step === 1 && <section><span className="eyebrow">STEP 02 · THE NEIGHBOURHOOD</span><h2>Where's your place?</h2><p>Only your neighbourhood shows up in public search. Your precise address is for serious requests.</p><div className="wizard-field-grid"><label className="form-field"><span>City</span><input value={form.city} onChange={set("city")} required placeholder="e.g. Bengaluru" /></label><label className="form-field"><span>Locality</span><input value={form.locality} onChange={set("locality")} required placeholder="e.g. Indiranagar" /></label><label className="form-field full-span"><span>Full address</span><input value={form.address} onChange={set("address")} required placeholder="Street address and building name" /></label><label className="form-field full-span"><span>Nearby landmark <small>optional</small></span><input value={form.landmark} onChange={set("landmark")} placeholder="e.g. 5 minutes from Metro station" /></label></div></section>}
        {step === 2 && <section><span className="eyebrow">STEP 03 · YOUR KIND OF ROOM</span><h2>The details make the difference.</h2><p>A few practical details help the right person find you.</p><div className="wizard-field-grid"><label className="form-field"><span>Room type</span><select value={form.roomType} onChange={set("roomType")}><option>Private room</option><option>Shared room</option><option>PG</option><option>1 BHK</option><option>2 BHK</option><option>3+ BHK</option></select></label><label className="form-field"><span>Sharing</span><select value={form.sharing} onChange={set("sharing")}><option>Private</option><option>2 sharing</option><option>3 sharing</option><option>4+ sharing</option></select></label><label className="form-field"><span>Bedrooms</span><input type="number" min="1" value={form.bedrooms} onChange={set("bedrooms")} /></label><label className="form-field"><span>Bathrooms</span><input type="number" min="1" value={form.bathrooms} onChange={set("bathrooms")} /></label><label className="form-field"><span>Furnishing</span><select value={form.furnishing} onChange={set("furnishing")}><option>Unfurnished</option><option>Semi-furnished</option><option>Fully furnished</option></select></label><label className="form-field"><span>Food</span><select value={form.food} onChange={set("food")}><option>Not included</option><option>Vegetarian</option><option>Veg and non-veg</option></select></label>        <label className="form-field"><span>Gender preference</span><select value={form.genderPreference} onChange={set("genderPreference")}><option>Any</option><option>Women</option><option>Men</option></select></label><label className="form-field"><span>Available from</span><input type="date" value={form.availableFrom} onChange={set("availableFrom")} /></label><label className="form-field"><span>Contact preference</span><select value={form.contactPreference} onChange={set("contactPreference")}><option>In-app</option><option>Phone after request</option></select></label></div><div className="amenities-picker"><span className="form-label">What comes with the room?</span><div>{amenityOptions.map((amenity) => <button type="button" className={form.amenities.includes(amenity) ? "amenity-selected" : ""} key={amenity} onClick={() => toggleAmenity(amenity)}>{form.amenities.includes(amenity) ? <Check size={14} /> : <Plus size={14} />}{amenity}</button>)}</div></div></section>}
        {step === 3 && <section><span className="eyebrow">STEP 04 · THE PICTURES</span><h2>Let the light in.</h2><p>A bright, honest photo helps someone feel the space before they visit. Up to 8 photos, JPG, PNG, or WebP.</p><label className="image-upload-drop"><ImagePlus size={27} /><strong>{uploading ? "Uploading photos…" : "Add photos of your room"}</strong><span>Choose up to {8 - form.images.length} more · 8 MB max each</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading || form.images.length >= 8} onChange={uploadImages} /></label>
          {form.images.length > 0 && <div className="uploaded-images">{form.images.map((image, index) => <div key={image}><img src={image} alt={`Uploaded room ${index + 1}`} /><div><button type="button" onClick={() => moveImage(index, -1)} disabled={index === 0}>Move left</button><button type="button" onClick={() => moveImage(index, 1)} disabled={index === form.images.length - 1}>Move right</button><button type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => setForm((current) => ({ ...current, images: current.images.filter((item) => item !== image) }))}><Trash2 size={14} /></button></div></div>)}</div>}
          {!form.images.length && <p className="upload-note">You can publish the listing without photos, but photos help renters imagine the place.</p>}
        </section>}
        <div className="wizard-actions">{step > 0 ? <button className="button button-secondary" onClick={() => setStep((current) => current - 1)} type="button"><ArrowLeft size={16} /> Back</button> : <span className="wizard-secure-note">No brokerage. No listing fees.</span>}
          {step < steps.length - 1 ? <button className="button button-primary" type="button" onClick={() => validateStep() && setStep((current) => current + 1)}>Next step <ArrowRight size={16} /></button> :
            <button className="button button-primary" type="button" onClick={submit} disabled={saving || uploading}>{saving ? "Publishing…" : id ? "Save changes" : "Publish my room"} <ArrowRight size={16} /></button>}
        </div>
      </div>
    </div>
  </div></main>;
}
