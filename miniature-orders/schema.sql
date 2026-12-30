CREATE TABLE IF NOT EXISTS miniature_orders (
  id uuid PRIMARY KEY,
  mode text NOT NULL CHECK (mode IN ('test','live')),
  request_id uuid NOT NULL,
  provider text NOT NULL CHECK (provider IN ('stripe','paypal')),
  provider_id text,
  checkout_url text,
  payment_id text,
  number bigserial UNIQUE,
  amount integer NOT NULL CHECK (amount > 700),
  items jsonb NOT NULL,
  email text,
  name text,
  address text,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Paid','Printing','Painting','Packing','Shipped','Delivered','On hold')),
  note text NOT NULL DEFAULT '',
  tracking text NOT NULL DEFAULT '',
  notified boolean NOT NULL DEFAULT false,
  shop_notified boolean NOT NULL DEFAULT false,
  created timestamptz(3) NOT NULL DEFAULT now(),
  updated timestamptz(3) NOT NULL DEFAULT now(),
  UNIQUE(mode,request_id),
  UNIQUE(mode,provider,provider_id),
  UNIQUE(mode,provider,payment_id),
  CHECK ((status='Pending') = (payment_id IS NULL))
);
CREATE INDEX IF NOT EXISTS miniature_fulfillment ON miniature_orders(mode,created DESC,number DESC) WHERE payment_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS shop_sender (
  mailbox text PRIMARY KEY,
  credential text NOT NULL,
  updated timestamptz NOT NULL DEFAULT now()
);
