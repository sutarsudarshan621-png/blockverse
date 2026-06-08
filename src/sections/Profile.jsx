import React, { useEffect, useState } from "react";
import "../index.css";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ethers } from "ethers";
import BVTTokenAbi from "c:/blockVerse/smart-contract/artifacts/contracts/BVtoken.sol/BuildVerseToken.json";
import BVNFTAbi from "c:/blockVerse/smart-contract/artifacts/contracts/BVNFT.sol/BVNFT.json";
import TreasuryAbi from "c:/blockVerse/smart-contract/artifacts/contracts/BVTreasury.sol/BVTreasury.json";
const BVT_MINT_COST = ethers.parseUnits("50", 18);
const TREASURY_ADDRESS = "0xA5630948a4967787f2a8E79279422F9E3F194c52";
const NFT_CONTRACT_ADDRESS = "0x2688F0eB06358a7223618f233fbD49b07C6D44f1";
const BVT_TOKEN_ADDRESS = "0x4E15FDF3aA09a621a6d49fD7A1Ea2B0792685176";

const Profile = () => {
  const [profile, setProfile] = useState(null);

  const [mintingModels, setMintingModels] = useState([]);
  const [bio, setBio] = useState("");

  const [avatarFile, setAvatarFile] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBioEditor, setShowBioEditor] = useState(false);
  const [balance, setBalance] = useState({ eth: "0", bvt: "0" });
  const [showTreasury, setShowTreasury] = useState(false);
  const [treasuryBalance, setTreasuryBalance] = useState("0");
  const [activeModelMenu, setActiveModelMenu] = useState(null);

  useGSAP(
    () => {
      gsap.from(".p-left-container", { y: -700, duration: 1 });
      gsap.from(".p-right-container", { x: 700, duration: 1 });
      gsap.from(".p-lastest-container", { y: 700, duration: 1 });
    },
    { dependencies: [] } // 👈 run once
  );

  useEffect(() => {
    const fetchProfile = async () => {
      const res = await fetch("http://localhost:5000/api/profile", {
        credentials: "include",
      });
      if (!res.ok) return;

      const data = await res.json();
      setProfile(data);

      if (data.user.wallet_address && window.ethereum) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const userAddress = data.user.wallet_address;

        // Get ETH balance
        const bal = await provider.getBalance(userAddress);
        const ethBalance = ethers.formatEther(bal);

        // Get BVT token balance
        const bvtContract = new ethers.Contract(
          BVT_TOKEN_ADDRESS,
          BVTTokenAbi.abi,
          provider
        );
        const bvtBalanceRaw = await bvtContract.balanceOf(userAddress);
        const bvtBalance = ethers.formatUnits(bvtBalanceRaw, 18); // Assuming 18 decimals

        setBalance({ eth: ethBalance, bvt: bvtBalance });
      }
      setBio(data.user.bio || "");
    };

    fetchProfile();
  }, []);

  const fetchTreasuryBalance = async () => {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const treasury = new ethers.Contract(
      TREASURY_ADDRESS,
      TreasuryAbi.abi,
      provider
    );

    const bal = await treasury.balance();
    setTreasuryBalance(ethers.formatUnits(bal, 18));
  };
  const claimBVT = async () => {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();

    const treasury = new ethers.Contract(
      TREASURY_ADDRESS,
      TreasuryAbi.abi,
      signer
    );

    const tx = await treasury.faucet();
    await tx.wait();

    alert("🎉 100 BVT claimed");

    fetchTreasuryBalance();
  };

  const uploadAvatar = async () => {
    if (!avatarFile) return;

    const formData = new FormData();
    formData.append("avatar", avatarFile);

    const res = await fetch("http://localhost:5000/api/profile/avatar", {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    if (!res.ok) {
      alert("Avatar upload failed");
      return;
    }

    const data = await res.json();

    setProfile((prev) => ({
      ...prev,
      user: { ...prev.user, avatar_cid: data.avatar_cid },
    }));

    setAvatarFile(null);
  };

  const removeAvatar = async () => {
    const res = await fetch("http://localhost:5000/api/profile/avatar", {
      method: "DELETE",
      credentials: "include",
    });

    if (!res.ok) {
      alert("Failed to remove avatar");
      return;
    }

    setProfile((prev) => ({
      ...prev,
      user: { ...prev.user, avatar_cid: null },
    }));
  };

  const saveBio = async () => {
    const res = await fetch("http://localhost:5000/api/profile/bio", {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bio }),
    });

    if (!res.ok) return;

    setProfile((prev) => ({
      ...prev,
      user: { ...prev.user, bio },
    }));
  };

  /* ================= ACTION HANDLERS ================= */

  /* ================= MINT NFT ================= */
  /* ================= MINT NFT ================= */
  const mintToNFT = async (model) => {
    if (!window.ethereum) {
      return alert("Wallet not connected");
    }

    // Disable button immediately
    setMintingModels((prev) => [...prev, model.id]);

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();

      // 1️⃣ Check BVT balance
      const bvtContract = new ethers.Contract(
        BVT_TOKEN_ADDRESS,
        BVTTokenAbi.abi,
        provider
      );

      const rawBalance = await bvtContract.balanceOf(userAddress);
      if (rawBalance < BVT_MINT_COST) {
        throw new Error("Insufficient BVT balance");
      }

      // 2️⃣ Pay 50 BVT to treasury
      const bvtWithSigner = bvtContract.connect(signer);
      const payTx = await bvtWithSigner.transfer(
        TREASURY_ADDRESS,
        BVT_MINT_COST
      );
      await payTx.wait();
      console.log("✅ Paid 50 BVT:", payTx.hash);

      // 3️⃣ Call backend to mint NFT
      const res = await fetch("http://localhost:5000/api/nft/mint", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelId: model.id,
          name: model.name,
          description: model.description || "",
          imageCID: model.image_cid,
        }),
      });

      // Handle HTTP errors
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Mint failed on server");
      }

      const data = await res.json();

      // 4️⃣ Update UI state
      setProfile((prev) => ({
        ...prev,
        models: prev.models.map((m) =>
          m.id === model.id
            ? {
                ...m,
                is_minted: true,
                nft_tx_hash: data.txHash,
                nft_contract_address: data.contractAddress,
              }
            : m
        ),
      }));

      alert(`🎉 NFT minted successfully!\nTx: ${data.txHash}`);
    } catch (err) {
      console.error("Mint error:", err);
      alert(`❌ Mint failed: ${err.message}`);
    } finally {
      // Enable button again in case of error
      setMintingModels((prev) => prev.filter((id) => id !== model.id));
    }
  };

  /* ================= POST TO COMMUNITY ================= */
  const postToCommunity = async (modelId) => {
    try {
      const res = await fetch(
        `http://localhost:5000/api/community/post/${modelId}`,
        {
          method: "POST",
          credentials: "include",
        }
      );

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to post");
      }

      const data = await res.json();
      alert(`🎉 Posted! You earned ${data.reward} BVT`);

      // Update profile state
      setProfile((prev) => ({
        ...prev,
        models: prev.models.map((m) =>
          m.id === modelId ? { ...m, is_posted: true } : m
        ),
      }));

      // Update BVT balance on-chain
      if (window.ethereum) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const userAddress = await provider
          .getSigner()
          .then((s) => s.getAddress());
        const bvtContract = new ethers.Contract(
          BVT_TOKEN_ADDRESS,
          BVTTokenAbi.abi,
          provider
        );
        const updatedBvt = ethers.formatUnits(
          await bvtContract.balanceOf(userAddress),
          18
        );

        setBalance((prev) => ({
          ...prev,
          bvt: updatedBvt,
        }));
      } else {
        // Fallback: add reward from backend if wallet not connected
        setBalance((prev) => ({
          ...prev,
          bvt: (Number(prev.bvt) + Number(data.reward)).toString(),
        }));
      }
    } catch (err) {
      console.error("Community post error:", err);
      alert(err.message);
    }
  };

  /* ================= DELETE MODEL ================= */
  const deleteModel = async (modelId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this model? This cannot be undone."
    );

    if (!confirmed) return;

    try {
      const res = await fetch(
        `http://localhost:5000/api/lego/model/${modelId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (!res.ok) {
        // Handle non-JSON responses safely
        let errorMsg;
        try {
          const data = await res.json();
          errorMsg = data.error || "Delete failed";
        } catch {
          errorMsg = await res.text(); // fallback to raw text
        }
        throw new Error(errorMsg);
      }

      // Remove from UI immediately
      setProfile((prev) => ({
        ...prev,
        models: prev.models.filter((m) => m.id !== modelId),
        totalModels: prev.totalModels - 1,
      }));

      alert("✅ Model deleted successfully");
    } catch (err) {
      console.error("Delete error:", err);
      alert(err.message);
    }
  };

  if (!profile) return <div className="profile">Loading...</div>;

  return (
    <div className="profile">
      <div className="parent">
        {/* LEFT */}
        <div className="p-left-container">
          {/* 3 DOT MENU */}
          <div className="profile-menu">
            <button
              className="dots-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              ⋮
            </button>

            {menuOpen && (
              <div className="menu-popup">
                <button
                  className="menu-item"
                  onClick={() =>
                    document.getElementById("avatar-upload").click()
                  }
                >
                  Choose & Save Photo
                </button>

                <input
                  type="file"
                  id="avatar-upload"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (!file) return;

                    if (file.size > 2 * 1024 * 1024) {
                      alert("Max file size is 2MB");
                      return;
                    }

                    setAvatarFile(file);
                    uploadAvatar(); // immediately upload after selection
                    setMenuOpen(false); // close menu
                  }}
                />

                {profile.user.avatar_cid && (
                  <button
                    className="menu-item danger"
                    onClick={() => {
                      removeAvatar();
                      setMenuOpen(false);
                    }}
                  >
                    Remove Photo
                  </button>
                )}

                <button
                  className="menu-item"
                  onClick={() => {
                    setShowBioEditor(true);
                    setMenuOpen(false);
                  }}
                >
                  Edit Bio
                </button>
              </div>
            )}
          </div>

          <div className="profile-circle">
            {profile.user.avatar_cid ? (
              <img
                src={`https://gateway.pinata.cloud/ipfs/${profile.user.avatar_cid}`}
                alt="avatar"
              />
            ) : (
              <span className="no-photo-text">No Photo</span>
            )}
          </div>

          <h1 className="profile-name">{profile.user.username}</h1>
          <p className="profile-tagline">{bio || "Add your bio"}</p>

          {showBioEditor && (
            <div className="bio-modal">
              <div className="bio-card">
                <h3>Edit Bio</h3>

                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={160}
                  placeholder="Tell something about yourself..."
                />

                <div className="bio-actions">
                  <button
                    className="save-bio-btn"
                    onClick={() => {
                      saveBio();
                      setShowBioEditor(false);
                    }}
                  >
                    edit Bio
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT */}
        <div className="p-right-container">
          <div className="stat">
            <span>Wallet</span>
            <p>
              {profile.user.wallet_address
                ? `${profile.user.wallet_address.slice(
                    0,
                    6
                  )}...${profile.user.wallet_address.slice(-4)}`
                : "Not connected"}
            </p>
          </div>

          <div className="stat">
            <span>ETH Balance</span>
            <p>{balance.eth.slice(0, 6)} ETH</p>
          </div>

          <div className="stat">
            <span>BVT Balance</span>
            <p>{Number(balance.bvt).toFixed(2)} BVT</p>
            <button
              onClick={() => {
                setShowTreasury(true);
                fetchTreasuryBalance();
              }}
            >
              Get BVT
            </button>
            {showTreasury && (
              <div className="treasury-modal">
                <div className="treasury-card">
                  <h3>🏦 BVT Treasury</h3>
                  <p>Available: {treasuryBalance} BVT</p>

                  <button onClick={claimBVT}>Claim 100 BVT (Free)</button>

                  <button onClick={() => setShowTreasury(false)}>Close</button>
                </div>
              </div>
            )}
          </div>

          <div className="stat">
            <span>Models</span>
            <p>{profile.totalModels}</p>
          </div>
        </div>

        {/* MODELS */}
        {/* MODELS */}
        <div className="p-lastest-container">
          <h3>My Models</h3>

          <div className="models">
            {profile.models.length === 0 && (
              <p style={{ opacity: 0.6 }}>No models created yet</p>
            )}

            {profile.models.map((model) => (
              <div key={model.id} className="model-card">
                {/* FULL IMAGE BACKGROUND */}
                <div
                  className="model-image"
                  style={{
                    backgroundImage: `url(https://gateway.pinata.cloud/ipfs/${model.image_cid})`,
                  }}
                />

                {/* 3 DOT MENU */}
                <button
                  className="model-menu-btn"
                  onClick={() =>
                    setActiveModelMenu(
                      activeModelMenu === model.id ? null : model.id
                    )
                  }
                >
                  ⋮
                </button>

                {/* DROPDOWN ACTIONS */}
                {activeModelMenu === model.id && (
                  <div className="model-menu">
                    {!model.is_minted && (
                      <button
                        onClick={() => {
                          mintToNFT(model);
                          setActiveModelMenu(null);
                        }}
                        disabled={mintingModels.includes(model.id)}
                      >
                        {mintingModels.includes(model.id)
                          ? "Minting..."
                          : "Mint NFT (50 BVT)"}
                      </button>
                    )}

                    {model.is_minted && !model.is_posted && (
                      <button
                        onClick={() => {
                          postToCommunity(model.id);
                          setActiveModelMenu(null);
                        }}
                      >
                        Post to Community (+10 BVT)
                      </button>
                    )}

                    {/* DELETE button is always available */}
                    <button
                      className="danger"
                      onClick={() => {
                        deleteModel(model.id);
                        setActiveModelMenu(null);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                )}

                {/* MODEL NAME + NFT INFO OVERLAY */}
                <div className="model-footer">
                  <span>{model.name}</span>

                  {model.is_minted && model.nft_tx_hash && (
                    <div className="nft-info">
                      <a
                        href={`https://sepolia.etherscan.io/tx/${model.nft_tx_hash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="etherscan-link"
                      >
                        View on Etherscan
                      </a>
                      <p className="contract-address">
                        Contract: {model.nft_contract_address.slice(0, 6)}...
                        {model.nft_contract_address.slice(-4)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      <button
        className=" apperbtn1 absolute h-20px bottom-5 left-10 px-3 py-1 rounded bg-yellow-400 font-bold text-black"
        onClick={() => window.history.back()}
      >
        ⬅ BACK
      </button>
      </div>
    </div>
  );
};

export default Profile;
