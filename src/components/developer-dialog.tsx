import { useState } from "react";
import devPhoto from "@/assets/developer.jpg.asset.json";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Code2, Github, Linkedin, Globe, Mail, Phone, Check, Sparkles } from "lucide-react";

const TECHNOLOGIES = [
  "React",
  "TypeScript",
  "Tailwind CSS",
  "TanStack Start",
  "Node.js",
  "PostgreSQL",
  "Neon",
  "JWT Auth",
];

const CONTRIBUTIONS = ["Frontend", "Backend & API", "Database", "Authentication", "Deployment"];

const LINKS = [
  { href: "https://github.com/ripro805", label: "GitHub", Icon: Github },
  {
    href: "https://www.linkedin.com/in/md-rifat-islam-rizvi-9b5273328/",
    label: "LinkedIn",
    Icon: Linkedin,
  },
  { href: "https://portfolio-rizvi-teal.vercel.app", label: "Portfolio", Icon: Globe },
];

export function DeveloperDialog() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="group inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3.5 py-2 text-xs font-semibold text-white/90 backdrop-blur-md shadow-lg transition-all duration-200 hover:bg-black/55 hover:border-white/40 hover:scale-[1.03]"
        >
          <Code2 className="h-3.5 w-3.5 text-white/80 transition-transform group-hover:rotate-6" />
          Developer
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-md p-0 overflow-hidden border-border/60 rounded-3xl">
        <div className="max-h-[85vh] overflow-y-auto">
          {/* Header */}
          <div className="px-6 pt-7 flex flex-col items-center gap-2">
            <div className="flex items-center gap-2 text-muted-foreground text-[11px] font-bold tracking-widest uppercase">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Developer
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
              Paid Project
            </span>
          </div>

          {/* Avatar */}
          <div className="px-6 mt-5 flex flex-col items-center text-center">
            <div className="h-28 w-28 rounded-full overflow-hidden border-4 border-primary shadow-(--shadow-glow) bg-secondary">
              <img
                src={devPhoto.url}
                alt="Md. Rifat Islam Rizvi"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <h3 className="mt-4 text-xl font-bold tracking-tight text-foreground">
              Md. Rifat Islam Rizvi
            </h3>
            <p className="text-sm text-primary font-semibold">Full Stack Developer</p>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Developed this project from concept to production.
            </p>
          </div>


          <div className="px-6 mt-5 space-y-5 pb-6">
            <div className="h-px bg-border" />

            <section>
              <div className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                Technologies
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TECHNOLOGIES.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-secondary text-secondary-foreground text-xs font-medium px-2.5 py-1 border border-border"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </section>

            <section>
              <div className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                Contributions
              </div>
              <ul className="grid grid-cols-2 gap-1.5">
                {CONTRIBUTIONS.map((c) => (
                  <li key={c} className="flex items-center gap-2 text-sm text-foreground">
                    <span className="grid place-items-center h-4 w-4 rounded-full bg-success/15 text-success">
                      <Check className="h-3 w-3" />
                    </span>
                    {c}
                  </li>
                ))}
              </ul>
            </section>

            <div className="grid grid-cols-3 gap-2">
              {LINKS.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card py-3 text-xs font-semibold text-foreground transition-all hover:border-primary/40 hover:bg-secondary hover:-translate-y-0.5"
                >
                  <Icon className="h-4 w-4 text-primary" />
                  {label}
                </a>
              ))}
            </div>

            <div className="rounded-2xl border border-border bg-secondary/50 p-4 space-y-2">
              <a
                href="mailto:rifatrizviofficial001@gmail.com"
                className="flex items-center gap-2 text-sm text-foreground hover:text-primary transition-colors"
              >
                <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="truncate">rifatrizviofficial001@gmail.com</span>
              </a>
              <a
                href="tel:+8801305612767"
                className="flex items-center gap-2 text-sm text-foreground hover:text-primary transition-colors"
              >
                <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                +8801305612767 (Call / WhatsApp)
              </a>
            </div>

            <a
              href="mailto:rifatrizviofficial001@gmail.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full rounded-xl bg-[image:var(--gradient-primary)] text-primary-foreground font-semibold py-3 text-sm shadow-(--shadow-glow) transition-transform hover:scale-[1.01]"
            >
              Contact Developer
            </a>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
