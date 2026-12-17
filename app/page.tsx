import Image from "next/image";
import Link from "next/link";
import { price, products, type Product } from "./catalog";
import { orderTestMode } from "./store/commerce";

const skills = [
  ["Blender", ["Criação de animações", "Animação de personagens rigados", "Validação de animações", "Exportação de animações para Unity"]],
  ["Unity", ["Integração de animações", "Implementação de mecânicas", "Validação de gameplay", "Câmera do jogador"]],
] as const;

function Brand() {
  return <Link className="brand" href="/" aria-label="Krewo, início"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>krewo<span className="brand-dot">.</span></Link>;
}

function DemoVideo({ title, poster, src }: { title: string; poster: string; src: string }) {
  return (
    <video className="demo-video" aria-label={title} poster={poster} controls playsInline preload="none" width={1600} height={900}>
      <source src={src} type="video/mp4" />
      <a href={src}>Abrir demonstração em MP4</a>
    </video>
  );
}

function Offer({ product, reference, bestseller }: { product: Product; reference: boolean; bestseller: boolean }) {
  const item = products[product];
  const bundle = product === "adventurer";
  return (
    <article className={`offer ${bundle ? "featured" : ""}`}>
      <div className="offer-top"><span className="eyebrow">{bundle ? "Template Unity + skills" : "Pacote de skills"}</span>
        {bundle && <span className="badge">{bestseller ? "Mais escolhido" : "Recomendado"}</span>}
      </div>
      <h3>{item.name}</h3>
      <p>{bundle ? "Uma base jogável para seu jogo de ação e aventura em terceira pessoa." : "Oito fluxos de trabalho para orientar seu agente de IA em produção 3D e gameplay."}</p>
      <ul className="checks">
        { (bundle
          ? ["Projeto Unity com cenas de demonstração", "Combate, furtividade, cobertura e travessia", "Inimigos com percepção e navegação", "As 8 skills de Blender e Unity inclusas"]
          : ["4 skills de Blender e 4 de Unity", "Animação, rigs, validação e exportação", "Gameplay, Animator e câmera em terceira pessoa", "Instruções e referências para o agente"]
        ).map((feature) => <li key={feature}>{feature}</li>) }
      </ul>
      <div className="offer-bottom">
        <div className="pricing">{reference && <del>{price(item.regularCents)}</del>}<strong>{price(item.cents)}</strong><span>Pagamento único</span></div>
        <form action="/api/checkout" method="post">
          <button className={`button ${bundle ? "primary" : "outline"}`} name="product" value={product}>Comprar {bundle ? "Adventurer" : "as skills"} <span aria-hidden="true">↗</span></button>
        </form>
      </div>
    </article>
  );
}

export default function Home() {
  const reference = process.env.KREWO_SHOW_REFERENCE_PRICES === "true";
  const bestseller = process.env.KREWO_SHOW_BESTSELLER === "true";
  return (
    <>
      <header className="site-header nav"><div className="wrap header-inner">
        <Brand />
        <nav aria-label="Principal"><a href="#adventurer">Adventurer</a><a href="#skills">Skills</a></nav>
        <a className="button nav-button primary" href="#ofertas">Ver ofertas <span aria-hidden="true">↗</span></a>
      </div></header>
      <main id="conteudo">
        <section className="hero" data-enter>
          <div className="wrap hero-grid">
            <div className="hero-copy hero-text">
              <span className="eyebrow"><span className="indicator" /> Recursos para gamedev</span>
              <h1>Template Unity e skills para <em>gamedev.</em></h1>
              <p>Comece com um template jogável de ação e aventura para Unity e acelere seu fluxo com 8 skills de Blender e Unity.</p>
              <div className="hero-actions"><a className="button primary" href="#ofertas">Ver ofertas <span aria-hidden="true">↗</span></a><a className="text-link" href="#gameplay">Ver gameplay <span aria-hidden="true">↓</span></a></div>
            </div>
            <figure className="hero-visual" data-visual>
              <Image src="/krewo/adventurer.webp" alt="O jogador cercado por três capangas na arena Cerco do Adventurer" fill preload sizes="(max-width: 820px) calc(100vw - 36px), (max-width: 1384px) 48vw, 628px" />
              <div className="media-tag"><span className="indicator" /> Adventurer <span className="tag-divider" /> Gameplay</div>
            </figure>
          </div>

        </section>
        <section className="section" id="adventurer">
          <div className="wrap">
            <div className="template-intro">
              <div className="section-title"><span className="eyebrow">Template Unity</span><h2>Adventurer</h2><p>Explore, enfrente inimigos e atravesse obstáculos em um projeto que você pode adaptar a partir do Inspector.</p></div>
              <div className="demo" id="gameplay">
                <h3>Gameplay no Unity</h3>
                <DemoVideo title="Gameplay do Adventurer na arena Cerco" poster="/krewo/gameplay-poster.webp" src="/krewo/gameplay-cerco.mp4" />
              </div>
            </div>
            <div className="features">
              <article><span className="feature-mark" aria-hidden="true">↗</span><h3>Movimento e travessia</h3><p>Câmera orbital, saltos, escaladas e esquivas direcionais, com teclado, mouse e controle.</p></article>
              <article><span className="feature-mark" aria-hidden="true">◎</span><h3>Combate e cobertura</h3><p>Combos corpo a corpo, impactos no cenário, armas de fogo, mira sobre o ombro e cobertura alta e baixa.</p></article>
              <article><span className="feature-mark" aria-hidden="true">◇</span><h3>Inimigos e furtividade</h3><p>Capangas patrulham, ouvem e investigam. Use o agachamento, o mato alto e as finalizações pelas costas.</p></article>
            </div>
            <p className="compat">Unity 6000.6.12f1 · URP · C# · Guia de extensão incluso</p>
          </div>
        </section>
        <section className="section skills-section" id="skills">
          <div className="wrap skills-grid">
            <div>
              <div className="section-title"><span className="eyebrow">Blender + Unity</span><h2>8 skills para seu agente de IA</h2><p>Oriente seu agente em cada etapa, da primeira pose ao teste da mecânica no Unity.</p></div>
              <div className="skill-lists">{skills.map(([tool, names]) => <div key={tool}><h3>{tool}</h3><ul>{names.map((name) => <li key={name}>{name}</li>)}</ul></div>)}</div>
            </div>
            <div className="demo">
              <h3>Estudos de animação no Blender</h3>
              <DemoVideo title="Animações do Adventurer no Blender, com furtividade e reação a impactos" poster="/krewo/animacoes-poster.webp" src="/krewo/animacoes-blender.mp4" />
            </div>
          </div>
        </section>
        <section className="section offers-section" id="ofertas">
          <div className="wrap">
            <div className="section-title"><span className="eyebrow christmas">Oferta de Natal</span><h2>Pacotes Krewo</h2><p>As oito skills já acompanham o Adventurer.</p></div>
            {orderTestMode() && <p className="checkout-note">Modo de teste · Os pagamentos são simulados e liberam arquivos de amostra.</p>}
            <div className="offers"><Offer product="adventurer" reference={reference} bestseller={bestseller} /><Offer product="skills" reference={reference} bestseller={bestseller} /></div>
            <p className="checkout-note">Pagamento via AbacatePay <span aria-hidden="true">·</span> Download após a confirmação</p>
          </div>
        </section>
      </main>
      <footer className="site-footer closing"><div className="wrap footer-inner"><Brand /><a href="#conteudo">Voltar ao topo ↑</a></div></footer>
    </>
  );
}
