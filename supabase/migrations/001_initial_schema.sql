-- KTP Immobilier - Schema initial
-- Roles: SUPER_ADMIN, AGENT, CLIENT

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis"; -- for GPS if needed, optional

-- Enums
CREATE TYPE user_role AS ENUM ('SUPER_ADMIN', 'AGENT', 'CLIENT');
CREATE TYPE property_type AS ENUM ('MAISON', 'TERRAIN');
CREATE TYPE property_subtype AS ENUM (
  'STUDIO', '2_PIECES', '3_PIECES', 'VILLA', 'DUPLEX',
  'RESIDENTIEL', 'AGRICOLE', 'COMMERCIAL'
);
CREATE TYPE transaction_type AS ENUM ('LOCATION', 'VENTE');
CREATE TYPE property_status AS ENUM (
  'BROUILLON', 'EN_ATTENTE', 'VALIDE', 'PUBLIE', 'LOUE', 'VENDU', 'ARCHIVE'
);
CREATE TYPE visit_status AS ENUM (
  'DEMANDE', 'ASSIGNEE', 'CONFIRMEE', 'REALISEE', 'ANNULEE'
);
CREATE TYPE reliability_level AS ENUM ('FAIBLE', 'MOYEN', 'ELEVE', 'EXCELLENT');

-- Profiles (extends auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'CLIENT',
  agent_code TEXT UNIQUE, -- e.g. KTPAG01
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Propriétaires (CRM)
CREATE TABLE public.proprietaires (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nom TEXT NOT NULL,
  prenoms TEXT,
  telephone TEXT NOT NULL,
  whatsapp TEXT,
  adresse TEXT,
  notes_internes TEXT,
  niveau_fiabilite reliability_level DEFAULT 'MOYEN',
  created_by UUID REFERENCES public.profiles(id),
  assigned_agent_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Biens
CREATE TABLE public.biens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  titre TEXT NOT NULL,
  description TEXT,
  prix NUMERIC(15,2) NOT NULL,
  type property_type NOT NULL,
  sous_type property_subtype,
  transaction transaction_type NOT NULL,
  adresse TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  status property_status NOT NULL DEFAULT 'BROUILLON',
  agent_id UUID REFERENCES public.profiles(id) NOT NULL,
  proprietaire_id UUID REFERENCES public.proprietaires(id) NOT NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Photos des biens
CREATE TABLE public.photos_biens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bien_id UUID REFERENCES public.biens(id) ON DELETE CASCADE NOT NULL,
  url TEXT NOT NULL,
  storage_path TEXT,
  is_cover BOOLEAN DEFAULT false,
  ordre INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Visites
CREATE TABLE public.visites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bien_id UUID REFERENCES public.biens(id) NOT NULL,
  client_id UUID REFERENCES public.profiles(id),
  agent_id UUID REFERENCES public.profiles(id),
  status visit_status NOT NULL DEFAULT 'DEMANDE',
  date_souhaitee TIMESTAMPTZ,
  date_confirmee TIMESTAMPTZ,
  notes_client TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rapports de visite
CREATE TABLE public.rapports_visites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  visite_id UUID REFERENCES public.visites(id) ON DELETE CASCADE NOT NULL UNIQUE,
  date_visite TIMESTAMPTZ NOT NULL,
  presence_client BOOLEAN DEFAULT true,
  observations TEXT,
  conclusion TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Photos rapport (optional)
CREATE TABLE public.photos_rapports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rapport_id UUID REFERENCES public.rapports_visites(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Conversations (liées à une visite ou un bien)
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  visite_id UUID REFERENCES public.visites(id),
  bien_id UUID REFERENCES public.biens(id),
  client_id UUID REFERENCES public.profiles(id),
  agent_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT conversation_link CHECK (visite_id IS NOT NULL OR bien_id IS NOT NULL)
);

-- Messages
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES public.profiles(id) NOT NULL,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  type TEXT,
  link TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Journal d'activités
CREATE TABLE public.journal_activites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Générations IA
CREATE TABLE public.generations_ia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bien_id UUID REFERENCES public.biens(id),
  prompt JSONB,
  titre_genere TEXT,
  description_generee TEXT,
  points_forts TEXT[],
  facebook_post TEXT,
  whatsapp_post TEXT,
  created_by UUID REFERENCES public.profiles(id),
  validated BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions financières
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bien_id UUID REFERENCES public.biens(id),
  type TEXT NOT NULL, -- LOYER, VENTE, DEPOT, COMMISSION
  montant NUMERIC(15,2) NOT NULL,
  description TEXT,
  date_transaction DATE DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Commissions agents
CREATE TABLE public.commissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_id UUID REFERENCES public.profiles(id) NOT NULL,
  transaction_id UUID REFERENCES public.transactions(id),
  montant NUMERIC(15,2) NOT NULL,
  pourcentage NUMERIC(5,2),
  statut TEXT DEFAULT 'EN_ATTENTE', -- EN_ATTENTE, PAYE
  date_paiement DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_biens_status ON public.biens(status);
CREATE INDEX idx_biens_agent ON public.biens(agent_id);
CREATE INDEX idx_biens_geo ON public.biens(latitude, longitude);
CREATE INDEX idx_visites_status ON public.visites(status);
CREATE INDEX idx_messages_conversation ON public.messages(conversation_id);
CREATE INDEX idx_proprietaires_agent ON public.proprietaires(assigned_agent_id);

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proprietaires ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photos_biens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rapports_visites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_activites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generations_ia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commissions ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user role
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Policies (basic - to be refined)

-- Profiles: users can read own, admin all
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.get_user_role() = 'SUPER_ADMIN');

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.get_user_role() = 'SUPER_ADMIN');

-- Biens: public can see PUBLIE, agents their own, admin all
CREATE POLICY "Public can view published properties" ON public.biens
  FOR SELECT USING (status = 'PUBLIE' OR agent_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN');

CREATE POLICY "Agents can insert properties" ON public.biens
  FOR INSERT WITH CHECK (
    public.get_user_role() IN ('AGENT', 'SUPER_ADMIN') AND agent_id = auth.uid()
  );

CREATE POLICY "Agents can update own properties" ON public.biens
  FOR UPDATE USING (
    agent_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN'
  );

-- Propriétaires: only agents assigned + admin. Never clients.
CREATE POLICY "Agents and admin can view proprietaires" ON public.proprietaires
  FOR SELECT USING (
    public.get_user_role() = 'SUPER_ADMIN' OR assigned_agent_id = auth.uid() OR created_by = auth.uid()
  );

CREATE POLICY "Agents can insert proprietaires" ON public.proprietaires
  FOR INSERT WITH CHECK (public.get_user_role() IN ('AGENT', 'SUPER_ADMIN'));

-- Visites
CREATE POLICY "Related users can view visits" ON public.visites
  FOR SELECT USING (
    client_id = auth.uid() OR agent_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN'
  );

CREATE POLICY "Clients can request visits" ON public.visites
  FOR INSERT WITH CHECK (
    public.get_user_role() = 'CLIENT' AND client_id = auth.uid()
  );

-- Messages & Conversations similar restrictions
CREATE POLICY "Participants can view conversations" ON public.conversations
  FOR SELECT USING (
    client_id = auth.uid() OR agent_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN'
  );

CREATE POLICY "Participants can view messages" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
      AND (c.client_id = auth.uid() OR c.agent_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN')
    )
  );

CREATE POLICY "Participants can send messages" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
      AND (c.client_id = auth.uid() OR c.agent_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN')
    )
  );

-- Notifications
CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid());

-- Trigger for new user profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'CLIENT')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_biens_updated_at BEFORE UPDATE ON public.biens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_visites_updated_at BEFORE UPDATE ON public.visites
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_proprietaires_updated_at BEFORE UPDATE ON public.proprietaires
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

COMMENT ON TABLE public.biens IS 'Biens immobiliers KTP - workflow BROUILLON -> EN_ATTENTE -> VALIDE -> PUBLIE';
COMMENT ON TABLE public.proprietaires IS 'CRM Propriétaires - données jamais visibles aux clients';
