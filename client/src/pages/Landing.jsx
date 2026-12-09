
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  BrainCircuit,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  Headset,
  Layers3,
  Menu,
  MessageSquare,
  Sparkles,
  Users,
  X,
  Zap,
  Globe,
  Workflow,
  Database,
  Target,
} from "lucide-react";

const features = [
  {
    icon: Bot,
    title: "AI-Powered Chatbot",
    description:
      "Automate customer conversations with an intelligent chatbot that responds using your business knowledge.",
    color: "bg-violet-100 text-violet-600",
  },
  {
    icon: Database,
    title: "Smart Knowledge Base",
    description:
      "Organize FAQs, documents, and website content to give your AI assistant accurate answers.",
    color: "bg-blue-100 text-blue-600",
  },
  {
    icon: MessageSquare,
    title: "Unified Inbox",
    description:
      "Manage customer conversations in one place and seamlessly hand off chats to your support team.",
    color: "bg-emerald-100 text-emerald-600",
  },
  {
    icon: Target,
    title: "Lead Management",
    description:
      "Capture potential customers automatically and keep track of every lead through your pipeline.",
    color: "bg-orange-100 text-orange-600",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Analytics & Reports",
    description:
      "Understand conversations, leads, AI usage, and support performance through meaningful insights.",
    color: "bg-pink-100 text-pink-600",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description:
      "Invite team members, manage workspace roles, and work together on customer support.",
    color: "bg-cyan-100 text-cyan-600",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your workspace",
    description:
      "Set up your business workspace and configure your support preferences.",
    icon: Layers3,
  },
  {
    number: "02",
    title: "Train your AI assistant",
    description:
      "Add FAQs, documents, and website content to your knowledge base.",
    icon: BrainCircuit,
  },
  {
    number: "03",
    title: "Automate customer support",
    description:
      "Connect your chatbot and manage conversations, leads, and performance.",
    icon: Workflow,
  },
];

const plans = [
  {
    name: "Starter",
    subtitle: "For individuals getting started",
    price: "Free to start",
    description: "Explore AI-powered customer support.",
    features: [
      "Workspace setup",
      "AI chatbot configuration",
      "Knowledge base management",
      "Customer conversation inbox",
      "Basic lead management",
    ],
    popular: false,
  },
  {
    name: "Growth",
    subtitle: "For growing support teams",
    price: "Flexible pricing",
    description: "Scale customer support with your team.",
    features: [
      "Everything in Starter",
      "Advanced analytics",
      "Team collaboration",
      "AI usage tracking",
      "Configurable usage limits",
      "Chatbot customization",
    ],
    popular: true,
  },
  {
    name: "Enterprise",
    subtitle: "For larger organizations",
    price: "Custom plan",
    description: "A solution tailored to your business.",
    features: [
      "Everything in Growth",
      "Workspace management",
      "Advanced team permissions",
      "Audit logs",
      "Data export",
      "Custom requirements",
    ],
    popular: false,
  },
];

const faqs = [
  {
    question: "What is VIRELEO Assist?",
    answer:
      "VIRELEO Assist is an AI-powered customer support and lead automation platform. It helps businesses automate customer conversations, manage knowledge, capture leads, and monitor support performance.",
  },
  {
    question: "How does the AI chatbot work?",
    answer:
      "You can add FAQs, documents, and website content to your knowledge base. The AI chatbot uses this information to generate relevant responses to customer questions.",
  },
  {
    question: "Can my team manage customer conversations?",
    answer:
      "Yes. You can invite team members, assign conversations to support agents, and manage customer interactions through the unified inbox.",
  },
  {
    question: "Can I customize my chatbot?",
    answer:
      "Yes. You can customize the chatbot name, welcome message, colors, position, avatar, suggested questions, and enable or disable the chatbot.",
  },
  {
    question: "Can I track leads and performance?",
    answer:
      "Yes. VIRELEO Assist provides lead management, analytics dashboards, conversation metrics, and AI usage tracking.",
  },
  {
    question: "Is my business data secure?",
    answer:
      "VIRELEO Assist provides authenticated access, workspace membership controls, and workspace-level data management features. Always configure your account and access permissions carefully.",
  },
];

function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen w-full overflow-hidden bg-white text-slate-900">

      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="flex h-20 w-full items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-200">
              <Bot size={23} />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight">VIRELEO</span>
              <span className="ml-1.5 text-xl font-medium tracking-tight text-violet-600">Assist</span>
              <p className="-mt-1 text-[10px] font-semibold tracking-[0.19em] text-slate-400">
                AI CUSTOMER SUPPORT
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 lg:flex">
            <a href="#features" className="text-sm font-medium text-slate-600 transition hover:text-violet-600">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 transition hover:text-violet-600">How it works</a>
            <a href="#pricing" className="text-sm font-medium text-slate-600 transition hover:text-violet-600">Pricing</a>
            <a href="#faq" className="text-sm font-medium text-slate-600 transition hover:text-violet-600">FAQ</a>
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link to="/login" className="rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
              Log in
            </Link>
            <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700">
              Get Started <ArrowRight size={16} />
            </Link>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-5 shadow-lg lg:hidden">
            <nav className="flex flex-col gap-4">
              <a href="#features" onClick={closeMenu} className="font-medium text-slate-700">Features</a>
              <a href="#how-it-works" onClick={closeMenu} className="font-medium text-slate-700">How it works</a>
              <a href="#pricing" onClick={closeMenu} className="font-medium text-slate-700">Pricing</a>
              <a href="#faq" onClick={closeMenu} className="font-medium text-slate-700">FAQ</a>
              <div className="flex gap-3 border-t border-slate-100 pt-4">
                <Link to="/login" onClick={closeMenu} className="flex-1 rounded-xl border border-slate-200 py-3 text-center text-sm font-semibold">
                  Log in
                </Link>
                <Link to="/register" onClick={closeMenu} className="flex-1 rounded-xl bg-violet-600 py-3 text-center text-sm font-semibold text-white">
                  Get Started
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main>

        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-violet-50 via-white to-indigo-50">
          <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-violet-200/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl" />

          <div className="relative grid w-full items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-10 lg:py-24">
            <div className="w-full">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white px-4 py-2 text-xs font-bold text-violet-700 shadow-sm">
                <Sparkles size={15} />
                AI-POWERED CUSTOMER SUPPORT PLATFORM
              </div>

              <h1 className="max-w-3xl text-4xl leading-[1.12] font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl xl:text-7xl">
                Customer support,
                <span className="block text-violet-600">made intelligent.</span>
              </h1>

              <p className="mt-7 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
                Automate conversations, capture leads, and empower your support
                team with one intelligent customer support platform.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-700">
                  Start Building <ArrowRight size={18} />
                </Link>
                <a href="#features" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-7 py-4 text-sm font-bold text-slate-700 transition hover:border-violet-300 hover:text-violet-700">
                  Explore Features
                </a>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500">
                <span className="flex items-center gap-2"><Check size={16} className="text-emerald-500" /> AI-powered support</span>
                <span className="flex items-center gap-2"><Check size={16} className="text-emerald-500" /> Team collaboration</span>
              </div>
            </div>

            {/* Product Preview */}
            <div className="relative mx-auto w-full max-w-2xl">
              <div className="absolute -inset-5 rounded-[2rem] bg-violet-200/40 blur-2xl" />
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-violet-200/50">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white">
                      <Bot size={19} />
                    </div>
                    <div>
                      <p className="text-sm font-bold">VIRELEO Assist</p>
                      <p className="text-xs text-emerald-600">AI Support Workspace</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">● Active</span>
                </div>

                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 sm:grid-cols-3">
                  {[
                    { label: "Conversations", value: "1,248", icon: MessageSquare },
                    { label: "Total Leads", value: "356", icon: Users },
                    { label: "AI Responses", value: "892", icon: Bot },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-slate-100 bg-white p-4">
                      <item.icon size={18} className="text-violet-600" />
                      <p className="mt-3 text-xl font-extrabold text-slate-900">{item.value}</p>
                      <p className="mt-1 text-[11px] font-medium text-slate-500">{item.label}</p>
                    </div>
                  ))}
                </div>

                <div className="p-5">
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold">Customer Conversations</p>
                      <p className="mt-1 text-xs text-slate-400">Workspace overview</p>
                    </div>
                    <span className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">Overview</span>
                  </div>

                  <div className="flex h-36 items-end gap-3 border-b border-slate-100 px-2">
                    {[42, 65, 50, 82, 60, 94, 72, 100, 76, 88, 65, 96].map((height, index) => (
                      <div key={index} className="flex flex-1 items-end">
                        <div className="w-full rounded-t-md bg-gradient-to-t from-violet-600 to-violet-400" style={{ height: `${height}%` }} />
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex justify-between text-[10px] text-slate-400">
                    <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
                  </div>

                  <div className="mt-5 flex items-center gap-3 rounded-xl border border-violet-100 bg-violet-50/70 p-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-white">
                      <Sparkles size={17} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">AI Assistant is ready</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">Your customer support, in one place.</p>
                    </div>
                    <Check size={18} className="ml-auto text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="absolute -left-5 top-24 hidden items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 shadow-xl sm:flex">
                <div className="rounded-lg bg-emerald-100 p-2 text-emerald-600"><Zap size={19} /></div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Smart automation</p>
                  <p className="text-[10px] text-slate-400">AI-powered workflow</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Overview strip */}
        <section className="border-y border-slate-100 bg-white py-8">
          <div className="flex w-full flex-wrap items-center justify-center gap-x-12 gap-y-5 px-4 text-sm font-semibold text-slate-500 sm:px-6 lg:px-10">
            <span className="flex items-center gap-2"><Headset size={18} className="text-violet-600" /> Customer Support</span>
            <span className="flex items-center gap-2"><BrainCircuit size={18} className="text-violet-600" /> Artificial Intelligence</span>
            <span className="flex items-center gap-2"><Workflow size={18} className="text-violet-600" /> Automation</span>
            <span className="flex items-center gap-2"><ChartNoAxesCombined size={18} className="text-violet-600" /> Business Insights</span>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-24 w-full px-4 py-20 sm:px-6 lg:px-10 lg:py-24">
          <div className="mx-auto w-full">
            <div className="mx-auto max-w-3xl text-center">
              <span className="text-xs font-extrabold tracking-[0.2em] text-violet-600">POWERFUL FEATURES</span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Everything your support team needs
              </h2>
              <p className="mt-5 leading-7 text-slate-500">
                Bring AI automation, customer conversations, lead management,
                and business insights together in one workspace.
              </p>
            </div>

            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="group rounded-2xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/60">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.color}`}>
                    <feature.icon size={23} />
                  </div>
                  <h3 className="mt-6 text-lg font-bold text-slate-900">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-500">{feature.description}</p>
                  <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-violet-600 opacity-0 transition group-hover:opacity-100">
                    Built for better support <ArrowRight size={15} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-24 w-full bg-slate-50 px-4 py-20 sm:px-6 lg:px-10 lg:py-24">
          <div className="w-full">
            <div className="mx-auto max-w-3xl text-center">
              <span className="text-xs font-extrabold tracking-[0.2em] text-violet-600">GET STARTED</span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Up and running in three steps</h2>
              <p className="mt-5 leading-7 text-slate-500">
                Set up your workspace, teach your AI assistant, and start managing customer support.
              </p>
            </div>

            <div className="mt-14 grid gap-8 md:grid-cols-3">
              {steps.map((step, index) => (
                <div key={step.number} className="relative rounded-2xl border border-slate-200 bg-white p-8">
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                      <step.icon size={24} />
                    </div>
                    <span className="text-4xl font-black text-violet-100">{step.number}</span>
                  </div>
                  <h3 className="mt-7 text-lg font-bold">{step.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-500">{step.description}</p>
                  {index !== 2 && <ArrowRight className="absolute -right-5 top-1/2 z-10 hidden -translate-y-1/2 text-violet-300 md:block" size={25} />}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Product overview */}
        <section className="w-full px-4 py-20 sm:px-6 lg:px-10 lg:py-24">
          <div className="grid w-full items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="text-xs font-extrabold tracking-[0.2em] text-violet-600">ONE CONNECTED WORKSPACE</span>
              <h2 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
                From customer questions to meaningful business insights.
              </h2>
              <p className="mt-5 leading-8 text-slate-500">
                VIRELEO Assist connects your AI chatbot, knowledge base,
                customer inbox, lead pipeline, and analytics. Give your team
                the tools to deliver consistent and organized customer support.
              </p>
              <div className="mt-8 space-y-4">
                {[
                  "Keep business knowledge organized",
                  "Handle AI and human conversations",
                  "Capture and manage customer leads",
                  "Monitor performance and AI usage",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3 text-sm font-semibold text-slate-700">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                      <Check size={14} />
                    </span>
                    {item}
                  </div>
                ))}
              </div>
              <Link to="/register" className="mt-9 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-violet-700">
                Create Your Workspace <ArrowRight size={17} />
              </Link>
            </div>

            <div className="rounded-3xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 p-6 sm:p-10">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {[
                  { icon: Bot, label: "AI Chatbot", color: "text-violet-600", bg: "bg-violet-100" },
                  { icon: Database, label: "Knowledge Base", color: "text-blue-600", bg: "bg-blue-100" },
                  { icon: MessageSquare, label: "Inbox", color: "text-emerald-600", bg: "bg-emerald-100" },
                  { icon: Target, label: "Leads", color: "text-orange-600", bg: "bg-orange-100" },
                  { icon: ChartNoAxesCombined, label: "Analytics", color: "text-pink-600", bg: "bg-pink-100" },
                  { icon: Users, label: "Team", color: "text-cyan-600", bg: "bg-cyan-100" },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl border border-white bg-white p-5 shadow-sm">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.bg} ${item.color}`}>
                      <item.icon size={22} />
                    </div>
                    <p className="mt-4 text-sm font-bold text-slate-800">{item.label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-4 text-sm font-bold text-white">
                <Globe size={18} /> One unified support platform
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-24 w-full bg-slate-50 px-4 py-20 sm:px-6 lg:px-10 lg:py-24">
          <div className="w-full">
            <div className="mx-auto max-w-3xl text-center">
              <span className="text-xs font-extrabold tracking-[0.2em] text-violet-600">PRICING</span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Plans that grow with your business</h2>
              <p className="mt-5 leading-7 text-slate-500">
                Choose the level of support that fits your business needs.
                Contact us for detailed plan limits and commercial pricing.
              </p>
            </div>

            <div className="mt-14 grid gap-6 lg:grid-cols-3">
              {plans.map((plan) => (
                <div key={plan.name} className={`relative rounded-2xl border bg-white p-8 ${plan.popular ? "border-violet-500 shadow-xl shadow-violet-100" : "border-slate-200 shadow-sm"}`}>
                  {plan.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-violet-600 px-4 py-1.5 text-xs font-bold text-white">
                      RECOMMENDED
                    </span>
                  )}
                  <h3 className="text-xl font-extrabold">{plan.name}</h3>
                  <p className="mt-2 text-sm text-slate-500">{plan.subtitle}</p>
                  <p className="mt-7 text-3xl font-extrabold text-violet-700">{plan.price}</p>
                  <p className="mt-2 text-sm text-slate-500">{plan.description}</p>
                  <Link to="/register" className={`mt-7 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold transition ${plan.popular ? "bg-violet-600 text-white hover:bg-violet-700" : "border border-slate-200 text-slate-700 hover:border-violet-300 hover:text-violet-700"}`}>
                    Get Started <ArrowRight size={16} />
                  </Link>
                  <div className="my-7 border-t border-slate-100" />
                  <p className="text-xs font-bold tracking-wider text-slate-400">PLAN FEATURES</p>
                  <ul className="mt-5 space-y-4">
                    {plan.features.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm text-slate-600">
                        <Check size={17} className="mt-0.5 shrink-0 text-emerald-500" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 w-full px-4 py-20 sm:px-6 lg:px-10 lg:py-24">
          <div className="mx-auto w-full max-w-5xl">
            <div className="text-center">
              <span className="text-xs font-extrabold tracking-[0.2em] text-violet-600">FAQ</span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Frequently asked questions</h2>
              <p className="mt-5 text-slate-500">Find answers to common questions about VIRELEO Assist.</p>
            </div>

            <div className="mt-12 space-y-3">
              {faqs.map((faq) => (
                <details key={faq.question} className="group rounded-xl border border-slate-200 bg-white p-5 open:border-violet-200 open:bg-violet-50/30">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-bold text-slate-800">
                    {faq.question}
                    <ChevronDown size={19} className="shrink-0 text-slate-400 transition group-open:rotate-180 group-open:text-violet-600" />
                  </summary>
                  <p className="mt-4 pr-8 text-sm leading-7 text-slate-500">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="w-full px-4 pb-20 sm:px-6 lg:px-10 lg:pb-24">
          <div className="relative w-full overflow-hidden rounded-3xl bg-violet-700 px-7 py-16 text-center sm:px-14">
            <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-36 -left-20 h-72 w-72 rounded-full bg-indigo-300/20 blur-2xl" />
            <div className="relative">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-white">
                <Sparkles size={27} />
              </div>
              <h2 className="mx-auto mt-6 max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Ready to make customer support smarter?
              </h2>
              <p className="mx-auto mt-5 max-w-xl leading-7 text-violet-100">
                Bring your conversations, knowledge, leads, and support team together with VIRELEO Assist.
              </p>
              <Link to="/register" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-4 text-sm font-bold text-violet-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50">
                Get Started Today <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-slate-200 bg-slate-950 text-white">
        <div className="grid w-full gap-12 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-10">
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
                <Bot size={22} />
              </div>
              <span className="text-xl font-extrabold">VIRELEO <span className="text-violet-400">Assist</span></span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
              An AI-powered customer support and lead automation platform designed to help businesses build better customer experiences.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold">Explore</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <a href="#features" className="transition hover:text-white">Features</a>
              <a href="#how-it-works" className="transition hover:text-white">How it works</a>
              <a href="#pricing" className="transition hover:text-white">Pricing</a>
              <a href="#faq" className="transition hover:text-white">FAQ</a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold">Account</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <Link to="/login" className="transition hover:text-white">Log in</Link>
              <Link to="/register" className="transition hover:text-white">Create account</Link>
              <Link to="/verify-email" className="transition hover:text-white">Email verification</Link>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 px-4 py-6 text-center text-xs text-slate-500 sm:px-6 lg:px-10">
          © {new Date().getFullYear()} VIRELEO Assist. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default Landing;
