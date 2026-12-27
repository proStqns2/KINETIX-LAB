import { randomUUID } from 'node:crypto';
import Document, {
  type DocumentContext,
  type DocumentInitialProps,
  Head,
  Html,
  Main,
  NextScript,
} from 'next/document';
import { securityHeaders } from '../../../../scripts/headers.mjs';

interface KinetixDocumentProps extends DocumentInitialProps {
  nonce: string;
}

export default class KinetixDocument extends Document<KinetixDocumentProps> {
  static override async getInitialProps(context: DocumentContext): Promise<KinetixDocumentProps> {
    const nonce = randomUUID();
    for (const [key, value] of Object.entries(securityHeaders({ nonce }))) {
      context.res?.setHeader(key, value);
    }
    const initialProps = await Document.getInitialProps(context);
    return { ...initialProps, nonce };
  }

  override render() {
    const { nonce } = this.props;
    return (
      <Html lang="fr" data-theme="studio" nonce={nonce}>
        <Head nonce={nonce}>
          <meta name="theme-color" content="#07090d" />
          <meta
            name="description"
            content="KINETIX LAB : intelligence artificielle et laboratoires virtuels de sciences de l’ingénieur."
          />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <script src="/theme.js" nonce={nonce} />
          <script src="/hero-preload.js" nonce={nonce} />
        </Head>
        <body>
          <Main />
          <NextScript nonce={nonce} />
        </body>
      </Html>
    );
  }
}
