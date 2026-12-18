import { Crown, Palette, Download, Shield, Info, Github, Mail, Twitter } from 'lucide-react';
import { NavLink } from 'react-router-dom';

export function SettingsPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="font-heading text-3xl font-semibold text-burgundy-950">Settings</h1>
        <p className="text-champagne-600 mt-1">Manage your RoyalVows Studio preferences</p>
      </div>

      <section className="card-premium p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-burgundy-950 rounded-xl flex items-center justify-center">
            <Crown className="w-6 h-6 text-antique-gold-950" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-burgundy-950">General</h2>
            <p className="text-champagne-600">Application preferences and account settings</p>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-champagne-100">
          <SettingItem
            label="Theme"
            description="Choose your preferred color scheme"
            action={
              <select className="input-field w-auto">
                <option>System Default</option>
                <option>Light</option>
                <option>Dark</option>
              </select>
            }
          />
          <SettingItem
            label="Language"
            description="Default language for new projects"
            action={
              <select className="input-field w-auto">
                <option>English</option>
                <option>Hindi</option>
                <option>Bilingual</option>
              </select>
            }
          />
          <SettingItem
            label="Auto-save drafts"
            description="Automatically save changes as you type"
            action={
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" defaultChecked />
                <div className="w-11 h-6 bg-champagne-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-antique-gold-950/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-champagne-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-burgundy-950"></div>
              </label>
            }
          />
        </div>
      </section>

      <section className="card-premium p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-burgundy-950 rounded-xl flex items-center justify-center">
            <Palette className="w-6 h-6 text-antique-gold-950" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-burgundy-950">Default Template Settings</h2>
            <p className="text-champagne-600">Configure default options for new invitations</p>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-champagne-100">
          <SettingItem
            label="Default Template"
            description="Template used for new projects"
            action={
              <select className="input-field w-auto">
                <option>Royal Burgundy</option>
                <option disabled>Pearl Ivory (Coming Soon)</option>
                <option disabled>Emerald Garden (Coming Soon)</option>
                <option disabled>Golden Palace (Coming Soon)</option>
              </select>
            }
          />
          <SettingItem
            label="Default Music"
            description="Background music for new projects"
            action={
              <NavLink to="/templates" className="btn-ghost text-sm">
                Manage Music Library
              </NavLink>
            }
          />
        </div>
      </section>

      <section className="card-premium p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-burgundy-950 rounded-xl flex items-center justify-center">
            <Download className="w-6 h-6 text-antique-gold-950" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-burgundy-950">Export & Rendering</h2>
            <p className="text-champagne-600">Default video output settings</p>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-champagne-100">
          <SettingItem
            label="Video Resolution"
            description="Default output resolution"
            action={
              <select className="input-field w-auto">
                <option>1080 × 1920 (Vertical)</option>
                <option>1920 × 1080 (Horizontal)</option>
                <option>1080 × 1080 (Square)</option>
              </select>
            }
          />
          <SettingItem
            label="Frame Rate"
            description="Frames per second"
            action={
              <select className="input-field w-auto">
                <option>30 FPS</option>
                <option>60 FPS</option>
              </select>
            }
          />
          <SettingItem
            label="Video Quality"
            description="Encoding quality preset"
            action={
              <select className="input-field w-auto">
                <option>High (Recommended)</option>
                <option>Medium</option>
                <option>Maximum</option>
              </select>
            }
          />
        </div>
      </section>

      <section className="card-premium p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-burgundy-950 rounded-xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-antique-gold-950" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-burgundy-950">Privacy & Data</h2>
            <p className="text-champagne-600">Manage your data and privacy preferences</p>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-champagne-100">
          <SettingItem
            label="Local Storage"
            description="All data is stored locally on your device"
            action={
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-700 text-sm rounded-full">
                <span className="w-2 h-2 bg-emerald-500 rounded-full" aria-hidden="true"></span>
                Active
              </span>
            }
          />
          <SettingItem
            label="Clear All Data"
            description="Delete all projects, media, and renders"
            action={
              <button className="btn-ghost text-red-600 hover:bg-red-50">
                Clear Data
              </button>
            }
          />
        </div>
      </section>

      <section className="card-premium p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-burgundy-950 rounded-xl flex items-center justify-center">
            <Info className="w-6 h-6 text-antique-gold-950" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-burgundy-950">About</h2>
            <p className="text-champagne-600">RoyalVows Studio information</p>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-champagne-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-dark-brown-900">Version</p>
              <p className="text-sm text-champagne-500">1.0.0</p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-dark-brown-900">License</p>
              <p className="text-sm text-champagne-500">MIT License</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="btn-ghost">
              <Github className="w-4 h-4 mr-1" aria-hidden="true" />
              GitHub
            </a>
            <a href="mailto:hello@royalvows.studio" className="btn-ghost">
              <Mail className="w-4 h-4 mr-1" aria-hidden="true" />
              Contact
            </a>
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="btn-ghost">
              <Twitter className="w-4 h-4 mr-1" aria-hidden="true" />
              Twitter
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

interface SettingItemProps {
  label: string;
  description: string;
  action: React.ReactNode;
}

function SettingItem({ label, description, action }: SettingItemProps) {
  return (
    <div className="flex items-center justify-between gap-4 flex-wrap">
      <div className="flex-1 min-w-[200px]">
        <p className="font-medium text-dark-brown-900">{label}</p>
        <p className="text-sm text-champagne-500">{description}</p>
      </div>
      <div className="flex-shrink-0">{action}</div>
    </div>
  );
}