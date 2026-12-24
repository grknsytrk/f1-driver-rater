import { m } from 'framer-motion';
import { CardStudioPage } from '../components/CardStudioPage';
import { SEOHead } from '../components/SEOHead';

export default function CardStudioRoute() {
    return (
        <m.div
            key="card-studio"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25 }}
        >
            <SEOHead
                title="F1 Card Studio – Custom Driver Season & Qualifying Card Maker"
                description="Create custom F1 career mode driver season and qualifying cards with your own portrait, team logo PNG, colors, GP flags, and race results. Export crisp 2x PNGs locally."
                path="/card-studio"
                keywords="f1 card maker, f1 season card generator, f1 career mode card, f1 my team card, custom f1 graphic"
            />
            <CardStudioPage />
        </m.div>
    );
}
