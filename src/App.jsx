import { useState } from "react";
import { ethers } from "ethers";
import { QRCodeCanvas } from "qrcode.react";
import axios from "axios";
import ABI from "./utils/BatikTrace.json";

const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

// GANTI DENGAN JWT BARU PINATA
const PINATA_JWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiJjYjBiNWFkMS00YjcyLTQ4YjYtODI5MS01MGNkNzUwMDE4NjIiLCJlbWFpbCI6ImlydWxiZXVoQGdtYWlsLmNvbSIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJwaW5fcG9saWN5Ijp7InJlZ2lvbnMiOlt7ImRlc2lyZWRSZXBsaWNhdGlvbkNvdW50IjoxLCJpZCI6IkZSQTEifSx7ImRlc2lyZWRSZXBsaWNhdGlvbkNvdW50IjoxLCJpZCI6Ik5ZQzEifV0sInZlcnNpb24iOjF9LCJtZmFfZW5hYmxlZCI6ZmFsc2UsInN0YXR1cyI6IkFDVElWRSJ9LCJhdXRoZW50aWNhdGlvblR5cGUiOiJzY29wZWRLZXkiLCJzY29wZWRLZXlLZXkiOiJjZTg2Y2RhYTMzMmYwYmViNDhkMSIsInNjb3BlZEtleVNlY3JldCI6IjBjZGQzNjIyY2Q1NTBlZjQ0MzNlODA2ODg2NzAwZGE1Y2Q4MDlmYzQ5MzRkYTY0NmE3OGYwMDVjMDg4MTgzNWIiLCJleHAiOjE4MDg2MzA1NTR9.pXNPHTihPdK_qX5_dFh0273GOlZipXXcXcF39cvjKVY";

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const initialCode = params.get("code");
  const [activeTab, setActiveTab] = useState(initialCode ? "konsumen" : "pengrajin");
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState("");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    motif: "",
    dyeType: "Pewarna Alami",
    location: "",
  });

  const [imageFile, setImageFile] = useState(null);
  const [generatedId, setGeneratedId] = useState("");

  const [searchId, setSearchId] = useState(initialCode || "");
  const [traceResult, setTraceResult] = useState(null);
  const [historyList, setHistoryList] = useState([]);

  const [distributorData, setDistributorData] = useState({
    id: "",
    status: "",
    location: "",
  });

  // CONNECT WALLET
  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert("Install MetaMask dulu!");
        return;
      }

      const provider = new ethers.providers.Web3Provider(window.ethereum);
      await provider.send("eth_requestAccounts", []);

      const signer = provider.getSigner();
      const address = await signer.getAddress();

      const instance = new ethers.Contract(
        contractAddress,
        ABI.abi,
        signer
      );

      setContract(instance);
      setAccount(address);
    } catch {
      alert("Gagal connect wallet");
    }
  };

  // LOGOUT
  const disconnectWallet = () => {
    setAccount("");
    setContract(null);
    setTraceResult(null);
    setHistoryList([]);
  };

  // UPLOAD IPFS VIA JWT
  const uploadToIPFS = async (file) => {
    const data = new FormData();
    data.append("file", file);

    const res = await axios.post(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      data,
      {
        maxBodyLength: Infinity,
        headers: {
          Authorization: `Bearer ${PINATA_JWT}`,
        },
      }
    );

    return `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`;
  };

  // REGISTER BATIK
  const handleRegisterBatik = async (e) => {
    e.preventDefault();

    if (!contract) {
      alert("Connect wallet dulu!");
      return;
    }

    try {
      setLoading(true);

      const newId = Math.floor(10000 + Math.random() * 90000);

      let imageUrl = "";

      if (imageFile) {
        imageUrl = await uploadToIPFS(imageFile);
      }

      const tx = await contract.registerBatik(
        newId,
        formData.name,
        formData.motif,
        formData.dyeType,
        formData.location,
        imageUrl
      );

      await tx.wait();

      setGeneratedId("BTM-" + newId);

      setFormData({
        name: "",
        motif: "",
        dyeType: "Pewarna Alami",
        location: "",
      });

      setImageFile(null);

      alert("Batik berhasil tercatat!");
    } catch (err) {
      console.error("FULL ERROR:", err);

      const msg =
        err?.response?.data?.error?.reason ||
        err?.response?.data?.error ||
        err?.response?.data ||
        err?.message ||
        JSON.stringify(err);

      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  // UPDATE STATUS
  const handleUpdateStatus = async (e) => {
    e.preventDefault();

    if (!contract) {
      alert("Connect wallet dulu!");
      return;
    }

    try {
      setLoading(true);

      const id = parseInt(distributorData.id.replace("BTM-", ""));

      const tx = await contract.updateStatus(
        id,
        distributorData.status,
        distributorData.location
      );

      await tx.wait();

      alert("Status berhasil diupdate!");

      setDistributorData({
        id: "",
        status: "",
        location: "",
      });
    } catch (err) {
      console.error(err);
      alert("Gagal update status");
    } finally {
      setLoading(false);
    }
  };

  // SEARCH
  const handleSearch = async (e) => {
    e.preventDefault();

    if (!contract) {
      alert("Connect wallet dulu!");
      return;
    }

    try {
      const id = parseInt(searchId.replace("BTM-", ""));

      const result = await contract.getBatik(id);
      const history = await contract.getHistory(id);

      setTraceResult({
        id: searchId,
        name: result[0],
        motif: result[1],
        dyeType: result[2],
        creator: result[3],
        image: result[4],
      });

      const formatted = history.map((item) => ({
        status: item.status,
        lokasi: item.lokasi,
        waktu: new Date(
          Number(item.waktu) * 1000
        ).toLocaleString("id-ID"),
      }));

      setHistoryList(formatted);
    } catch {
      setTraceResult("NOT_FOUND");
      setHistoryList([]);
    }
  };


  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col">

      {/* NAVBAR */}
      <nav className="w-full sticky top-0 z-50 bg-surface">
        <div className="flex justify-between items-center px-4 md:px-8 py-4 max-w-screen-2xl mx-auto bg-surface-container-low md:rounded-b-xl shadow-sm">
          <div className="text-xl md:text-2xl font-bold tracking-tighter text-primary font-headline">
            MaduraTrace
          </div>
          
          <div className="hidden md:flex gap-8 font-headline text-sm font-bold tracking-wide">
            <button 
              onClick={() => setActiveTab("pengrajin")} 
              className={`transition-all hover:opacity-80 active:scale-95 duration-200 ${activeTab === 'pengrajin' ? 'text-secondary border-b-2 border-secondary pb-1' : 'text-on-surface'}`}
            >
              Registrasi
            </button>
            <button 
              onClick={() => setActiveTab("distributor")} 
              className={`transition-all hover:opacity-80 active:scale-95 duration-200 ${activeTab === 'distributor' ? 'text-secondary border-b-2 border-secondary pb-1' : 'text-on-surface'}`}
            >
              Distributor
            </button>
            <button 
              onClick={() => setActiveTab("konsumen")} 
              className={`transition-all hover:opacity-80 active:scale-95 duration-200 ${activeTab === 'konsumen' ? 'text-secondary border-b-2 border-secondary pb-1' : 'text-on-surface'}`}
            >
              Cek Keaslian
            </button>
          </div>

          <div className="flex gap-4 items-center">
            {account && (
              <span className="text-sm font-medium text-primary hidden md:block">
                {account.slice(0, 6)}...{account.slice(-4)}
              </span>
            )}
            <button
              onClick={account ? disconnectWallet : connectWallet}
              className="bg-primary text-on-primary px-4 md:px-6 py-2 md:py-2.5 rounded-full font-medium hover:bg-primary-container transition-colors active:scale-95 transition-transform duration-200 text-sm"
            >
              {account ? "Logout" : "Connect Wallet"}
            </button>
            <button className="md:hidden text-primary">
              <span className="material-symbols-outlined text-2xl">menu</span>
            </button>
          </div>
        </div>
      </nav>

      {/* MOBILE MENU (Simple Inline Tabs for Mobile) */}
      <div className="md:hidden flex overflow-x-auto gap-4 px-4 py-3 bg-surface border-b border-outline-variant/20">
        <button onClick={() => setActiveTab("pengrajin")} className={`text-sm font-bold whitespace-nowrap ${activeTab === 'pengrajin' ? 'text-secondary border-b-2 border-secondary pb-1' : 'text-on-surface'}`}>Registrasi</button>
        <button onClick={() => setActiveTab("distributor")} className={`text-sm font-bold whitespace-nowrap ${activeTab === 'distributor' ? 'text-secondary border-b-2 border-secondary pb-1' : 'text-on-surface'}`}>Distributor</button>
        <button onClick={() => setActiveTab("konsumen")} className={`text-sm font-bold whitespace-nowrap ${activeTab === 'konsumen' ? 'text-secondary border-b-2 border-secondary pb-1' : 'text-on-surface'}`}>Cek Keaslian</button>
      </div>

      <main className="flex-grow flex flex-col items-center p-4 md:p-8 relative overflow-x-hidden w-full">
        {/* PENGRAJIN */}
        {activeTab === "pengrajin" && (
          <div className="w-full max-w-2xl bg-surface-container-lowest rounded-xl shadow-[0_32px_64px_-12px_rgba(25,28,28,0.06)] p-6 md:p-12 relative my-4 md:my-8 border border-outline-variant/10">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-surface-container-low rounded-full opacity-50 blur-3xl pointer-events-none"></div>
            <div className="relative z-10">
              <header className="mb-8 md:mb-10 text-center">
                <h1 className="font-headline text-3xl md:text-4xl font-extrabold text-primary mb-3">Registrasi Batik</h1>
                <p className="font-body text-on-surface-variant text-sm">Weave the digital provenance of your masterpiece into the immutable ledger.</p>
              </header>

              <form onSubmit={handleRegisterBatik} className="space-y-6 md:space-y-8">
                <div className="space-y-2">
                  <label className="block font-label text-sm font-semibold text-primary">Nama Batik</label>
                  <input
                    className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 font-body text-on-surface focus:ring-0 focus:border-b focus:border-secondary focus:bg-surface-container-highest transition-colors placeholder:text-on-surface/40"
                    placeholder="e.g., Gentongan Pamekasan"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-label text-sm font-semibold text-primary">Motif</label>
                  <input
                    className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 font-body text-on-surface focus:ring-0 focus:border-b focus:border-secondary focus:bg-surface-container-highest transition-colors placeholder:text-on-surface/40"
                    placeholder="e.g., Sekar Jagad"
                    value={formData.motif}
                    onChange={(e) => setFormData({ ...formData, motif: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-label text-sm font-semibold text-primary">Lokasi Pembuatan</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">location_on</span>
                    <input
                      className="w-full bg-surface-container-low border-none rounded-xl pl-12 pr-4 py-3 font-body text-on-surface focus:ring-0 focus:border-b focus:border-secondary focus:bg-surface-container-highest transition-colors placeholder:text-on-surface/40"
                      placeholder="e.g., Tanjung Bumi, Bangkalan"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="block font-label text-sm font-semibold text-primary">Upload Foto Batik</label>
                  <div 
                    className="border-2 border-dashed border-outline-variant rounded-xl p-6 md:p-8 flex flex-col items-center justify-center bg-surface-container-low transition-all hover:bg-surface-container-high group cursor-pointer relative"
                    onClick={() => document.getElementById('fotoBatik').click()}
                  >
                    <div className="mb-4 p-4 rounded-full bg-primary-fixed-dim/20 text-primary group-hover:scale-110 transition-transform">
                      <span className="material-symbols-outlined text-4xl">photo_camera</span>
                    </div>
                    <p className="text-sm text-on-surface-variant font-medium mb-1">Ambil atau pilih foto kain batik</p>
                    <p className="text-xs text-on-surface-variant/60">{imageFile ? imageFile.name : "JPG, PNG max 10MB"}</p>
                    <input
                      accept="image/*"
                      className="hidden"
                      id="fotoBatik"
                      type="file"
                      onChange={(e) => setImageFile(e.target.files[0])}
                    />
                    <button className="mt-4 px-6 py-2 bg-primary/10 text-primary rounded-lg text-sm font-bold hover:bg-primary hover:text-on-primary transition-all" type="button">
                      {imageFile ? "Ganti File" : "Pilih File"}
                    </button>
                  </div>
                </div>

                <div className="pt-4 md:pt-6">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-primary text-on-primary rounded-xl py-4 font-headline text-lg font-bold hover:bg-primary-fixed-dim hover:text-primary transition-all duration-300 flex items-center justify-center gap-2 shadow-[0_8px_16px_-4px_rgba(0,38,27,0.2)] disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>add_link</span>
                    {loading ? "Loading..." : "Simpan ke Blockchain"}
                  </button>
                </div>
              </form>

              {generatedId && (
                <div className="mt-8 text-center bg-surface-container-low p-6 rounded-xl border border-outline-variant/30">
                  <h3 className="font-bold text-secondary text-lg flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined icon-fill">verified</span>
                    Berhasil Tercatat
                  </h3>
                  <div className="text-2xl font-bold my-4 font-mono text-primary bg-surface-container-highest py-2 px-4 rounded-lg inline-block tracking-wider">
                    {generatedId}
                  </div>
                  <div className="flex justify-center mt-2">
                    <QRCodeCanvas
                      value={`http://localhost:5173/?code=${generatedId}`}
                      size={160}
                      className="rounded-xl shadow-sm p-3 bg-white"
                    />
                  </div>
                </div>
              )}

              <div className="mt-8 text-center">
                <p className="font-label text-xs text-on-surface-variant flex items-center justify-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">verified_user</span>
                  Data dienkripsi dan diamankan di jaringan MaduraTrace
                </p>
              </div>
            </div>
          </div>
        )}

        {/* DISTRIBUTOR */}
        {activeTab === "distributor" && (
          <div className="w-full max-w-2xl bg-surface-container-lowest rounded-xl shadow-[0_32px_64px_-12px_rgba(25,28,28,0.06)] p-6 md:p-12 relative my-4 md:my-8 border border-outline-variant/10">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-surface-container-low rounded-full opacity-50 blur-3xl pointer-events-none"></div>
            <div className="relative z-10">
              <header className="mb-8 md:mb-10 text-center">
                <h1 className="font-headline text-3xl md:text-4xl font-extrabold text-primary mb-3">Update Distribusi</h1>
                <p className="font-body text-on-surface-variant text-sm">Catat perjalanan produk ke dalam blockchain untuk transparansi.</p>
              </header>

              <form onSubmit={handleUpdateStatus} className="space-y-6 md:space-y-8">
                <div className="space-y-2">
                  <label className="block font-label text-sm font-semibold text-primary">ID Batik</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">qr_code_scanner</span>
                    <input
                      className="w-full bg-surface-container-low border-none rounded-xl pl-12 pr-4 py-3 font-body text-on-surface focus:ring-0 focus:border-b focus:border-secondary focus:bg-surface-container-highest transition-colors placeholder:text-on-surface/40"
                      placeholder="e.g., BTM-12345"
                      value={distributorData.id}
                      onChange={(e) => setDistributorData({ ...distributorData, id: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block font-label text-sm font-semibold text-primary">Status / Keterangan</label>
                  <input
                    className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 font-body text-on-surface focus:ring-0 focus:border-b focus:border-secondary focus:bg-surface-container-highest transition-colors placeholder:text-on-surface/40"
                    placeholder="e.g., Tiba di Galeri Jakarta"
                    value={distributorData.status}
                    onChange={(e) => setDistributorData({ ...distributorData, status: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-label text-sm font-semibold text-primary">Lokasi Sekarang</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">location_on</span>
                    <input
                      className="w-full bg-surface-container-low border-none rounded-xl pl-12 pr-4 py-3 font-body text-on-surface focus:ring-0 focus:border-b focus:border-secondary focus:bg-surface-container-highest transition-colors placeholder:text-on-surface/40"
                      placeholder="e.g., Jakarta Selatan"
                      value={distributorData.location}
                      onChange={(e) => setDistributorData({ ...distributorData, location: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="pt-4 md:pt-6">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-secondary-container text-on-secondary-container rounded-xl py-4 font-headline text-lg font-bold hover:bg-secondary-fixed-dim transition-all duration-300 flex items-center justify-center gap-2 shadow-[0_8px_16px_-4px_rgba(124,88,0,0.2)] disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>update</span>
                    {loading ? "Loading..." : "Update Status"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* KONSUMEN */}
        {activeTab === "konsumen" && (
          <div className="w-full">
            {!traceResult && (
              <div className="z-10 w-full max-w-3xl mx-auto flex flex-col items-center text-center space-y-10 my-10 md:my-16">
                <div className="space-y-6 relative z-10 px-4">
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label text-sm font-semibold shadow-sm">
                    <span className="material-symbols-outlined text-[18px]">verified_user</span>
                    Digital Provenance
                  </span>
                  <h1 className="font-headline text-4xl md:text-5xl lg:text-6xl font-extrabold text-primary leading-tight tracking-tight">
                    Cek Keaslian Batik
                  </h1>
                  <p className="font-body text-base md:text-lg text-on-surface-variant max-w-xl mx-auto leading-relaxed">
                    Masukkan Trace ID dari Batik Madura Anda untuk mengakses riwayat digitalnya secara transparan.
                  </p>
                </div>

                <form onSubmit={handleSearch} className="w-full max-w-2xl mx-auto bg-surface-container-lowest rounded-xl shadow-[0_32px_64px_-12px_rgba(25,28,28,0.06)] p-2 flex flex-col md:flex-row gap-4 items-stretch relative overflow-hidden z-10 border border-outline-variant/10">
                  <div className="absolute inset-y-0 left-0 w-2 bg-gradient-to-b from-primary to-primary-container hidden md:block"></div>
                  <div className="flex-grow relative pl-4 md:pl-6 flex items-center">
                    <span className="material-symbols-outlined text-outline-variant absolute left-4 md:left-6">qr_code_scanner</span>
                    <input
                      className="w-full bg-transparent border-none font-body text-on-surface placeholder:text-outline-variant focus:ring-0 text-base md:text-lg py-4 pl-10 pr-4 outline-none transition-colors border-b-2 border-transparent focus:border-secondary"
                      placeholder="e.g., BTM-12345"
                      value={searchId}
                      onChange={(e) => setSearchId(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="bg-secondary-container text-on-secondary-container hover:bg-secondary-fixed-dim transition-colors duration-300 font-label font-bold text-base px-6 md:px-8 py-4 rounded-lg flex items-center justify-center gap-2 flex-shrink-0 group">
                    <span>Verifikasi</span>
                    <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
                  </button>
                </form>

                {traceResult === "NOT_FOUND" && (
                  <div className="bg-error-container text-on-error-container px-6 py-4 rounded-xl flex items-center gap-3 relative z-10">
                    <span className="material-symbols-outlined">error</span>
                    <span className="font-medium">Data tidak ditemukan. Pastikan ID yang Anda masukkan benar.</span>
                  </div>
                )}
                
                <div className="flex flex-wrap justify-center gap-6 md:gap-8 pt-8 opacity-80 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined">link</span>
                    </div>
                    <div className="text-left">
                      <p className="font-label text-xs font-bold text-on-surface uppercase tracking-wider">Immutable</p>
                      <p className="font-body text-sm text-on-surface-variant">Blockchain Ledger</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined">history_edu</span>
                    </div>
                    <div className="text-left">
                      <p className="font-label text-xs font-bold text-on-surface uppercase tracking-wider">Artisan</p>
                      <p className="font-body text-sm text-on-surface-variant">Direct Origin</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {traceResult && traceResult !== "NOT_FOUND" && (
              <div className="w-full max-w-7xl mx-auto py-4 md:py-8 space-y-12 md:space-y-16">
                <button onClick={() => setTraceResult(null)} className="flex items-center gap-2 text-primary hover:text-secondary transition-colors font-semibold mb-4 px-2">
                  <span className="material-symbols-outlined">arrow_back</span> Kembali ke Pencarian
                </button>

                <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 items-center">
                  <div className="relative rounded-xl overflow-hidden aspect-square md:aspect-[4/5] bg-surface-container-low shadow-[0_32px_64px_-12px_rgba(25,28,28,0.06)] border border-outline-variant/10">
                    {traceResult.image ? (
                      <img src={traceResult.image} alt="Batik" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-primary-fixed-dim/10 text-primary/40">
                        <span className="material-symbols-outlined text-6xl mb-2">image_not_supported</span>
                        <span className="font-medium text-sm">Tidak ada foto</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-primary/90 to-transparent"></div>
                    <div className="absolute bottom-6 left-6 right-6 md:bottom-8 md:left-8 md:right-8">
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-xs font-semibold tracking-wide mb-3 md:mb-4">
                        Authenticity Verified
                        <span className="material-symbols-outlined ml-1 text-[16px] icon-fill">verified</span>
                      </span>
                      <h1 className="font-headline text-3xl md:text-4xl lg:text-5xl font-bold text-on-primary mb-2 tracking-tight leading-tight">{traceResult.name}</h1>
                      <p className="text-on-primary/80 font-body text-sm md:text-lg">Motif: {traceResult.motif} • Artisan: {traceResult.creator.slice(0, 6)}...{traceResult.creator.slice(-4)}</p>
                    </div>
                  </div>

                  <div className="space-y-6 md:space-y-8 px-2 md:px-0">
                    <div>
                      <h2 className="font-headline text-2xl md:text-3xl font-bold text-primary mb-3 md:mb-4">Detail Batik</h2>
                      <p className="text-on-surface-variant font-body text-base md:text-lg leading-relaxed">
                        Kain batik ini telah terdaftar dan tercatat di blockchain, memastikan keaslian dan melestarikan warisan budaya Madura.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                      <div className="bg-surface-container-lowest rounded-xl p-6 hover:bg-surface-container transition-colors duration-300 border border-outline-variant/10 shadow-sm">
                        <span className="material-symbols-outlined text-secondary mb-3 md:mb-4 text-3xl">water_drop</span>
                        <h3 className="font-headline font-bold text-lg md:text-xl text-primary mb-1 md:mb-2">Pewarna</h3>
                        <p className="text-sm md:text-base text-on-surface-variant">{traceResult.dyeType}</p>
                      </div>
                      <div className="bg-surface-container-lowest rounded-xl p-6 hover:bg-surface-container transition-colors duration-300 border border-outline-variant/10 shadow-sm">
                        <span className="material-symbols-outlined text-secondary mb-3 md:mb-4 text-3xl">fingerprint</span>
                        <h3 className="font-headline font-bold text-lg md:text-xl text-primary mb-1 md:mb-2">Trace ID</h3>
                        <p className="text-sm md:text-base font-mono text-on-surface-variant truncate">{traceResult.id}</p>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="grid grid-cols-1 lg:grid-cols-3 gap-10 md:gap-16 px-2 md:px-0">
                  <div className="lg:col-span-2 space-y-6 md:space-y-8">
                    <h2 className="font-headline text-2xl md:text-3xl font-bold text-primary border-b border-surface-container-high pb-4">Riwayat Perjalanan (The Digital Loom)</h2>
                    
                    {historyList.length === 0 ? (
                      <p className="text-on-surface-variant">Belum ada riwayat distribusi untuk batik ini.</p>
                    ) : (
                      <div className="relative pl-6 md:pl-8 space-y-8 md:space-y-12 before:absolute before:inset-0 before:ml-[11px] md:before:ml-[15px] before:-translate-x-px before:h-full before:w-[2px] before:bg-outline-variant/20">
                        {historyList.map((item, i) => (
                          <div key={i} className="relative flex items-start group">
                            <div className={`absolute left-[-24px] md:left-[-32px] w-4 h-4 rounded-full ${i === historyList.length - 1 ? 'bg-secondary ring-4 ring-surface shadow-[0_0_0_8px_rgba(253,202,105,0.2)]' : 'bg-surface-container-highest ring-4 ring-surface'} z-10 mt-1.5 transition-all duration-300 group-hover:scale-110`}></div>
                            <div className={`bg-surface-container-lowest rounded-xl p-5 md:p-6 shadow-[0_8px_24px_-8px_rgba(25,28,28,0.04)] w-full border border-surface-container-low hover:shadow-[0_16px_32px_-8px_rgba(25,28,28,0.08)] transition-shadow duration-300 ${i !== historyList.length - 1 ? 'opacity-80' : ''}`}>
                              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start mb-2 gap-1 sm:gap-0">
                                <h3 className="font-headline font-bold text-lg text-primary">{item.status}</h3>
                                <span className={`text-xs md:text-sm font-medium ${i === historyList.length - 1 ? 'text-secondary' : 'text-on-surface-variant'}`}>{item.waktu}</span>
                              </div>
                              <p className="text-on-surface-variant text-sm flex items-center gap-2">
                                <span className="material-symbols-outlined text-[16px]">location_on</span>
                                {item.lokasi}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div className="lg:col-span-1">
                    <div className="bg-gradient-to-br from-primary to-primary-container rounded-xl p-6 md:p-8 shadow-[0_32px_64px_-12px_rgba(25,28,28,0.06)] sticky top-32 text-on-primary">
                      <div className="flex items-center space-x-3 mb-6 border-b border-primary-fixed/20 pb-4">
                        <span className="material-symbols-outlined text-secondary-container text-3xl">account_tree</span>
                        <h3 className="font-headline font-bold text-xl">Ledger Details</h3>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <span className="text-xs text-on-primary/60 block mb-1 uppercase tracking-wider">Contract Address</span>
                          <div className="bg-surface-variant/20 backdrop-blur-[20px] rounded p-2 flex items-center justify-between border border-outline-variant/20 overflow-hidden">
                            <span className="font-mono text-xs truncate mr-2">{contractAddress}</span>
                          </div>
                        </div>
                        <div>
                          <span className="text-xs text-on-primary/60 block mb-1 uppercase tracking-wider">Blockchain</span>
                          <p className="font-medium flex items-center text-sm">
                              Localhost (Hardhat)
                              <span className="material-symbols-outlined ml-2 text-[16px] text-secondary-container icon-fill">check_circle</span>
                          </p>
                        </div>
                        <div>
                          <span className="text-xs text-on-primary/60 block mb-1 uppercase tracking-wider">Total History</span>
                          <p className="font-medium flex items-center text-sm">
                              {historyList.length} Nodes
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="w-full py-8 md:py-12 bg-surface-container-low mt-auto border-t border-outline-variant/10">
        <div className="max-w-7xl mx-auto px-6 md:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-lg font-bold text-primary font-headline">
            MaduraTrace
          </div>
          <div className="text-on-surface-variant font-body text-xs uppercase tracking-widest text-center">
            © 2026 MaduraTrace. Weaving Digital Provenance via The Digital Loom.
          </div>
        </div>
      </footer>
    </div>
  );
}