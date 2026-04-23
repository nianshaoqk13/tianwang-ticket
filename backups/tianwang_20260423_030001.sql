--
-- PostgreSQL database dump
--

\restrict WxDB3Ntr96koyBKljHdRKJSkMMcDXbakcA1jSn2qdQY6iDj2lqVaGZCvTIisqyt

-- Dumped from database version 15.16
-- Dumped by pg_dump version 15.16

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: DeviceStatus; Type: TYPE; Schema: public; Owner: tianwang
--

CREATE TYPE public."DeviceStatus" AS ENUM (
    'ONLINE',
    'OFFLINE',
    'FAULT',
    'MAINTENANCE',
    'DECOMMISSIONED'
);


ALTER TYPE public."DeviceStatus" OWNER TO tianwang;

--
-- Name: RequisitionStatus; Type: TYPE; Schema: public; Owner: tianwang
--

CREATE TYPE public."RequisitionStatus" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED'
);


ALTER TYPE public."RequisitionStatus" OWNER TO tianwang;

--
-- Name: RequisitionType; Type: TYPE; Schema: public; Owner: tianwang
--

CREATE TYPE public."RequisitionType" AS ENUM (
    'REQUISITION',
    'RETURN'
);


ALTER TYPE public."RequisitionType" OWNER TO tianwang;

--
-- Name: TicketPriority; Type: TYPE; Schema: public; Owner: tianwang
--

CREATE TYPE public."TicketPriority" AS ENUM (
    'LOW',
    'NORMAL',
    'HIGH',
    'URGENT'
);


ALTER TYPE public."TicketPriority" OWNER TO tianwang;

--
-- Name: TicketStatus; Type: TYPE; Schema: public; Owner: tianwang
--

CREATE TYPE public."TicketStatus" AS ENUM (
    'PENDING',
    'ASSIGNED',
    'IN_PROGRESS',
    'PENDING_REVIEW',
    'COMPLETED',
    'CLOSED',
    'REOPENED'
);


ALTER TYPE public."TicketStatus" OWNER TO tianwang;

--
-- Name: TicketType; Type: TYPE; Schema: public; Owner: tianwang
--

CREATE TYPE public."TicketType" AS ENUM (
    'FAULT_REPAIR',
    'REGULAR_MAINT',
    'EMERGENCY',
    'INSPECTION',
    'UPGRADE',
    'OTHER',
    'NEW_BUILD'
);


ALTER TYPE public."TicketType" OWNER TO tianwang;

--
-- Name: TransactionType; Type: TYPE; Schema: public; Owner: tianwang
--

CREATE TYPE public."TransactionType" AS ENUM (
    'INBOUND',
    'OUTBOUND',
    'RETURN',
    'USE',
    'ADJUST',
    'TRANSFER_OUT',
    'TRANSFER_IN'
);


ALTER TYPE public."TransactionType" OWNER TO tianwang;

--
-- Name: TransferStatus; Type: TYPE; Schema: public; Owner: tianwang
--

CREATE TYPE public."TransferStatus" AS ENUM (
    'PENDING',
    'APPROVED',
    'COMPLETED',
    'REJECTED',
    'CANCELLED'
);


ALTER TYPE public."TransferStatus" OWNER TO tianwang;

--
-- Name: UserRole; Type: TYPE; Schema: public; Owner: tianwang
--

CREATE TYPE public."UserRole" AS ENUM (
    'ADMIN',
    'MANAGER',
    'TECHNICIAN',
    'VIEWER'
);


ALTER TYPE public."UserRole" OWNER TO tianwang;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO tianwang;

--
-- Name: device_categories; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.device_categories (
    id text NOT NULL,
    name text NOT NULL,
    code text,
    parent_id text,
    level integer DEFAULT 1 NOT NULL,
    sort integer DEFAULT 0 NOT NULL,
    remark text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.device_categories OWNER TO tianwang;

--
-- Name: devices; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.devices (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    type text NOT NULL,
    category_id text,
    location text NOT NULL,
    longitude double precision,
    latitude double precision,
    ip_address text,
    status public."DeviceStatus" DEFAULT 'ONLINE'::public."DeviceStatus" NOT NULL,
    manufacturer text,
    model text,
    install_date timestamp(3) without time zone,
    last_check_at timestamp(3) without time zone,
    remark text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    cable_meters double precision,
    contact_name text,
    contact_phone text,
    meter_no text,
    pole_installed boolean DEFAULT false NOT NULL,
    power_type text
);


ALTER TABLE public.devices OWNER TO tianwang;

--
-- Name: inventory_items; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.inventory_items (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    category text,
    specification text,
    unit text DEFAULT '个'::text NOT NULL,
    stock_qty integer DEFAULT 0 NOT NULL,
    min_qty integer DEFAULT 5 NOT NULL,
    price double precision,
    location text,
    remark text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.inventory_items OWNER TO tianwang;

--
-- Name: inventory_transactions; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.inventory_transactions (
    id text NOT NULL,
    item_id text NOT NULL,
    type public."TransactionType" NOT NULL,
    quantity integer NOT NULL,
    before_qty integer NOT NULL,
    after_qty integer NOT NULL,
    operator_id text NOT NULL,
    technician_id text,
    ticket_id text,
    remark text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    serial_no text
);


ALTER TABLE public.inventory_transactions OWNER TO tianwang;

--
-- Name: inventory_transfers; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.inventory_transfers (
    id text NOT NULL,
    item_id text NOT NULL,
    quantity integer NOT NULL,
    from_location text,
    to_location text,
    to_user_id text,
    status public."TransferStatus" DEFAULT 'PENDING'::public."TransferStatus" NOT NULL,
    reason text,
    requester_id text NOT NULL,
    approver_id text,
    approved_at timestamp(3) without time zone,
    completed_at timestamp(3) without time zone,
    remark text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.inventory_transfers OWNER TO tianwang;

--
-- Name: operation_logs; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.operation_logs (
    id text NOT NULL,
    ticket_id text NOT NULL,
    user_id text NOT NULL,
    action text NOT NULL,
    old_value text,
    new_value text,
    remark text,
    ip_address text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.operation_logs OWNER TO tianwang;

--
-- Name: requisition_items; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.requisition_items (
    id text NOT NULL,
    requisition_id text NOT NULL,
    item_id text NOT NULL,
    quantity integer NOT NULL,
    approved_qty integer
);


ALTER TABLE public.requisition_items OWNER TO tianwang;

--
-- Name: requisitions; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.requisitions (
    id text NOT NULL,
    type public."RequisitionType" NOT NULL,
    status public."RequisitionStatus" DEFAULT 'PENDING'::public."RequisitionStatus" NOT NULL,
    requester_id text NOT NULL,
    approver_id text,
    approved_at timestamp(3) without time zone,
    remark text,
    reject_reason text,
    ticket_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.requisitions OWNER TO tianwang;

--
-- Name: system_configs; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.system_configs (
    id text NOT NULL,
    key text NOT NULL,
    value text NOT NULL,
    description text,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.system_configs OWNER TO tianwang;

--
-- Name: technician_inventory; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.technician_inventory (
    id text NOT NULL,
    item_id text NOT NULL,
    user_id text NOT NULL,
    quantity integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.technician_inventory OWNER TO tianwang;

--
-- Name: ticket_attachments; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.ticket_attachments (
    id text NOT NULL,
    ticket_id text NOT NULL,
    file_name text NOT NULL,
    file_path text NOT NULL,
    file_size integer NOT NULL,
    file_type text NOT NULL,
    uploaded_by text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.ticket_attachments OWNER TO tianwang;

--
-- Name: ticket_comments; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.ticket_comments (
    id text NOT NULL,
    ticket_id text NOT NULL,
    user_id text NOT NULL,
    content text NOT NULL,
    images text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.ticket_comments OWNER TO tianwang;

--
-- Name: tickets; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.tickets (
    id text NOT NULL,
    ticket_no text NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    type public."TicketType" DEFAULT 'FAULT_REPAIR'::public."TicketType" NOT NULL,
    priority public."TicketPriority" DEFAULT 'NORMAL'::public."TicketPriority" NOT NULL,
    status public."TicketStatus" DEFAULT 'PENDING'::public."TicketStatus" NOT NULL,
    device_id text,
    creator_id text NOT NULL,
    assignee_id text,
    deadline timestamp(3) without time zone,
    started_at timestamp(3) without time zone,
    completed_at timestamp(3) without time zone,
    closed_at timestamp(3) without time zone,
    solution text,
    result_remark text,
    work_longitude double precision,
    work_latitude double precision,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    "currentStep" integer DEFAULT 1 NOT NULL,
    step1_at timestamp(3) without time zone,
    step1_photos text,
    step1_remark text,
    step1_status text,
    step2_at timestamp(3) without time zone,
    step2_cable_meters double precision,
    step2_contact_name text,
    step2_contact_phone text,
    step2_meter_no text,
    step2_photos text,
    step2_power_type text,
    step2_remark text,
    step2_status text,
    step3_at timestamp(3) without time zone,
    step3_photos text,
    step3_status text,
    step4_at timestamp(3) without time zone,
    step4_ip_address text,
    step4_photos text,
    step4_status text,
    step3_remark text DEFAULT ''::text,
    step4_remark text DEFAULT ''::text
);


ALTER TABLE public.tickets OWNER TO tianwang;

--
-- Name: users; Type: TABLE; Schema: public; Owner: tianwang
--

CREATE TABLE public.users (
    id text NOT NULL,
    username text NOT NULL,
    password text NOT NULL,
    real_name text NOT NULL,
    phone text,
    avatar text,
    role public."UserRole" DEFAULT 'TECHNICIAN'::public."UserRole" NOT NULL,
    department text,
    is_active boolean DEFAULT true NOT NULL,
    wx_open_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.users OWNER TO tianwang;

--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
\.


--
-- Data for Name: device_categories; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.device_categories (id, name, code, parent_id, level, sort, remark, is_active, created_at, updated_at) FROM stdin;
cat-west	经开区	JKQ	\N	1	2		t	2026-04-17 13:43:10.85	2026-04-17 13:51:07.799
cat-east	广安区	GAQ	\N	1	1		t	2026-04-17 13:43:10.847	2026-04-17 13:51:17.268
cat-north	岳池县	YCX	\N	1	3		t	2026-04-17 13:43:10.853	2026-04-17 13:51:27.129
bbd63f41-3d47-4f96-8e02-ffd4a628dd00	天网赋能项目		cat-east	2	0		t	2026-04-17 14:32:20.154	2026-04-17 14:32:20.154
4d2eff0a-c827-4d42-b6ca-c5bdb8717901	智慧校园		cat-east	2	0		t	2026-04-17 14:32:26.994	2026-04-17 14:32:26.994
49658ff7-4750-4e61-82ed-107a3d1c2452	天网维护		cat-west	2	0		t	2026-04-17 14:32:34.613	2026-04-17 14:32:34.613
3806f355-f293-4d8c-abeb-041e092448b7	雪亮维护		cat-west	2	0		t	2026-04-17 14:32:42.77	2026-04-17 14:32:42.77
fd5222f9-6d63-4e5f-ab22-dfcba11ff602	天网新建2026		cat-north	2	0		t	2026-04-17 14:32:50.686	2026-04-17 14:33:03.037
cat-yuechi-2025	2025天网新建	\N	cat-north	2	0	\N	t	2026-04-21 06:39:15.083	2026-04-21 06:39:15.083
\.


--
-- Data for Name: devices; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.devices (id, code, name, type, category_id, location, longitude, latitude, ip_address, status, manufacturer, model, install_date, last_check_at, remark, created_at, updated_at, cable_meters, contact_name, contact_phone, meter_no, pole_installed, power_type) FROM stdin;
b8498160-eaf0-48a0-bac3-e5f9611bee5a	DXICEC一期站前广场车库202080	DXICEC一期站前广场车库202080	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593827	30.454105	51.150.202.80	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.834	\N	\N	\N	\N	f	\N
ef6ea159-98f3-4cfa-9a87-08b3adca4692	DXICEC一期站前广场车库二202087	DXICEC一期站前广场车库二202087	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593827	30.454105	51.150.202.87	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.836	\N	\N	\N	\N	f	\N
4b3b7e2a-9223-443e-9576-ed755bf28380	DXICEC二期木桥街车库205036	DXICEC二期木桥街车库205036	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.595055	30.452375	51.150.205.36	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.838	\N	\N	\N	\N	f	\N
f56d1451-6e1f-4a33-8a92-b9facac59400	DXICEC二期木桥街车库R205036	DXICEC二期木桥街车库R205036	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.595055	30.452375	51.150.205.36	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.839	\N	\N	\N	\N	f	\N
285d3e26-89f1-4cab-963a-30166b892371	cs	洪州大道农业银行门口人脸抓拍两个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00		106.637973	30.483974		MAINTENANCE			\N	\N		2026-04-17 15:09:58.777	2026-04-20 07:09:59.1	\N	\N	\N	\N	f	\N
1bed5360-94f2-408f-8bc0-3104a675bdf4	DXICEC二期站前广场车库202083	DXICEC二期站前广场车库202083	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594872	30.453397	51.150.202.83	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.841	\N	\N	\N	\N	f	\N
f2df9b5a-dc74-479a-a420-26fe98a8b246	DXICEC二期站前广场车库二202088	DXICEC二期站前广场车库二202088	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594872	30.453397	51.150.202.88	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.843	\N	\N	\N	\N	f	\N
d80d70c3-391f-4ca2-8953-e18e25e3f0dc	DX一孵化器东门230113	DX一孵化器东门230113	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.692253	30.465562	51.151.230.113	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.845	\N	\N	\N	\N	f	\N
e6a65483-6988-4635-9740-afedaa8286bc	DX一孵化器东门230121	DX一孵化器东门230121	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.692253	30.465562	51.151.230.121	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.846	\N	\N	\N	\N	f	\N
de2d7840-3922-4cd7-9888-e07c6b68cdd6	DX一孵化器南门230114	DX一孵化器南门230114	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.69289	30.465122	51.151.230.114	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.848	\N	\N	\N	\N	f	\N
25412537-ccf1-4c1d-8400-af54e9953749	DX一期安置房后门230153	DX一期安置房后门230153	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.666082	30.472431	51.151.230.153	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.849	\N	\N	\N	\N	f	\N
123416da-6a83-4986-93ad-a71a2d3545a3	DX一期安置房大门230152	DX一期安置房大门230152	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.666723	30.472506	51.151.230.152	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.851	\N	\N	\N	\N	f	\N
50446d44-2866-4c98-a928-c0599698cc22	DX万贯二期中庭左207182	DX万贯二期中庭左207182	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600535	30.451204	51.150.207.182	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.852	\N	\N	\N	\N	f	\N
ae6a354e-e82b-4a8a-aaeb-895c226a93ef	DX万贯二期中庭左R207182	DX万贯二期中庭左R207182	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600535	30.451204	51.150.207.182	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.854	\N	\N	\N	\N	f	\N
5de51611-3421-44de-a758-b2d91a7cdcd7	DX万贯二期中庭左二207183	DX万贯二期中庭左二207183	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600535	30.451204	51.150.207.183	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.855	\N	\N	\N	\N	f	\N
519f775c-e1ef-427d-9d7f-3db35bc664a1	DX万贯二期中庭左二R207183	DX万贯二期中庭左二R207183	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600535	30.451204	51.150.207.183	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.856	\N	\N	\N	\N	f	\N
423981c2-da81-46a1-a7fa-bff1fb2503f8	DX万贯桃园路202151	DX万贯桃园路202151	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598471	30.448708	51.150.202.151	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.858	\N	\N	\N	\N	f	\N
57456bd0-37e6-48b6-a114-df11c708de44	DX三期安置房大门230155	DX三期安置房大门230155	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.672887	30.470626	51.151.230.155	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.859	\N	\N	\N	\N	f	\N
47f26d3a-e851-4ec3-a6e8-1043033deaea	DX三湾庙枣罗站前右202059	DX三湾庙枣罗站前右202059	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603514	30.445047	51.150.202.59	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.861	\N	\N	\N	\N	f	\N
4be0817f-2ae8-4610-992d-a9857fa86138	YC2025-0384	朝阳街道龙湖观澜西门口左侧	2025天网新建	cat-yuechi-2025	岳池县	106.475308	30.521306	\N	MAINTENANCE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.907	2026-04-22 09:13:46.78	\N	\N	\N	\N	f	\N
056b7365-116e-42df-8f28-0c2687751299	88203	巴上草原入口001	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7757674052732	30.63551005787623	\N	MAINTENANCE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.849	2026-04-22 08:42:35.188	\N	\N	\N	\N	f	\N
410225ee-a308-49cc-9f07-55babc25df90	DX152县道中间处207106	DX152县道中间处207106	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.610774	30.450577	51.150.207.106	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.826	\N	\N	\N	\N	f	\N
3362a358-fd71-4636-8855-71f1142eaa7c	DX152县道中间处二201081	DX152县道中间处二201081	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.610774	30.450577	51.150.201.81	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.829	\N	\N	\N	\N	f	\N
4f6751af-10df-4b2f-90df-d1adcc24073e	DXICEC一期旭岩街车库202079	DXICEC一期旭岩街车库202079	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592683	30.454238	51.150.202.79	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.831	\N	\N	\N	\N	f	\N
b4c1ab5d-753c-4339-b09e-f46709817c9f	DXICEC一期旭岩街车库二202086	DXICEC一期旭岩街车库二202086	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592683	30.454238	51.150.202.86	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.833	\N	\N	\N	\N	f	\N
9b7bc3e4-8e31-44f2-88ae-7b67c7bdffc8	88121	体育公园红绿灯路口球机2	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6597118273059	30.4451361094807	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.686	2026-04-19 03:47:28.11	\N	\N	\N	\N	f	\N
8c8c4b68-19e3-4153-bd1e-14728fbb0773	88069	葫芦岛新增点位003	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6251390407555	30.47171867859345	\N	FAULT	\N	\N	\N	\N	\N	2026-04-19 03:46:16.767	2026-04-20 06:44:01.24	\N	\N	\N	\N	f	\N
7bc0e940-adb9-49c0-bb24-319655f6fbf3	DX三湾庙枣罗站前左202065	DX三湾庙枣罗站前左202065	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603634	30.444947	51.150.202.65	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.864	\N	\N	\N	\N	f	\N
cdb21a2d-44ec-4800-99aa-fb140c7271ff	DX三湾庙枣罗蚕房左202062	DX三湾庙枣罗蚕房左202062	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603574	30.445858	51.150.202.62	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.865	\N	\N	\N	\N	f	\N
2e8100c8-8ac5-4756-9e63-ec69c350b206	DX三湾庙枣罗迎宾右202063	DX三湾庙枣罗迎宾右202063	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604614	30.445117	51.150.202.63	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.867	\N	\N	\N	\N	f	\N
95cdfb9d-64a6-4e86-9f41-d856a7be3882	DX三湾庙枣罗迎宾左202148	DX三湾庙枣罗迎宾左202148	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604734	30.445238	51.150.202.148	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.868	\N	\N	\N	\N	f	\N
8e184ef9-9b15-4ce0-b8bf-3af74a40ddd4	DX三湾庙蚕房站前右200111	DX三湾庙蚕房站前右200111	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599862	30.447828	51.150.200.111	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.87	\N	\N	\N	\N	f	\N
c698215c-2432-4ebc-8639-2f0c9f24f1b0	DX三湾庙蚕房站前右200113	DX三湾庙蚕房站前右200113	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599842	30.447798	51.150.200.113	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.871	\N	\N	\N	\N	f	\N
592ffdb9-2cee-4e80-b6d3-acafd18f4ccd	DX三湾庙蚕房站前左200112	DX三湾庙蚕房站前左200112	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600022	30.447708	51.150.200.112	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.873	\N	\N	\N	\N	f	\N
5be1d0ac-1751-4c6a-8193-f3c4f83e08d2	DX三湾庙蚕房站前左200115	DX三湾庙蚕房站前左200115	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600012	30.447698	51.150.200.115	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.874	\N	\N	\N	\N	f	\N
ac40b6da-3df0-4a7d-88f1-52c8bfa7eba6	DX三湾庙蚕房迎宾右200114	DX三湾庙蚕房迎宾右200114	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600732	30.447988	51.150.200.114	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.875	\N	\N	\N	\N	f	\N
9cb0cb10-131d-46d8-872f-4a6730c92492	DX三湾庙蚕房迎宾左202147	DX三湾庙蚕房迎宾左202147	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600862	30.448108	51.150.202.147	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.877	\N	\N	\N	\N	f	\N
e39e7a02-0614-44cd-9e19-9373f05e19e9	DX三湾枣罗蚕房湾右202196	DX三湾枣罗蚕房湾右202196	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603914	30.445808	51.150.202.196	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.878	\N	\N	\N	\N	f	\N
8c3ad6fd-42ed-4e87-9a07-64411b10ddb4	DX上河原著大门口205125	DX上河原著大门口205125	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.614568	30.466413	51.150.205.125	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.881	\N	\N	\N	\N	f	\N
28dec2fe-26ea-49b3-843f-a7a3fa21ef0d	DX东西次干道玖源材230008	DX东西次干道玖源材230008	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.847969	30.502251	51.151.230.8	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.882	\N	\N	\N	\N	f	\N
0fe7e137-96c1-48e2-b720-5902066a08f1	DX东西次干道玖源材230009	DX东西次干道玖源材230009	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.847969	30.502251	51.151.230.9	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.884	\N	\N	\N	\N	f	\N
fc8efc9f-3482-488d-9452-e95f21bd459c	DX东阳国际帛楠城201069	DX东阳国际帛楠城201069	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604154	30.445581	51.150.201.69	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.885	\N	\N	\N	\N	f	\N
b573ea33-ff15-49ca-b70b-76c83cb5c419	DX中原路师大附九中大门229058	DX中原路师大附九中大门229058	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.672441	30.474356	51.151.229.58	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.887	\N	\N	\N	\N	f	\N
6ac5b383-c9e7-49f6-a6cf-36557a0adf90	DX中原路检测站路口230093	DX中原路检测站路口230093	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.670976	30.477312	51.151.230.93	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.888	\N	\N	\N	\N	f	\N
0a59a995-d2ba-42bf-81b5-1dd98a9c5b11	DX中原路检测站路口230094	DX中原路检测站路口230094	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.670976	30.477312	51.151.230.94	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.89	\N	\N	\N	\N	f	\N
251600db-93b8-497a-884b-a2fd9592b731	DX中建钢构综合体230117	DX中建钢构综合体230117	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.685101	30.466695	51.151.230.117	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.891	\N	\N	\N	\N	f	\N
7040bab1-a17c-4c3e-ac52-2cec7bfc7da3	DX中建钢构综合体门口230118	DX中建钢构综合体门口230118	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.685101	30.466695	51.151.230.118	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.893	\N	\N	\N	\N	f	\N
32cdb9e5-d263-4721-a0da-f44288e685f3	DX中杰生活广场斜对面200109	DX中杰生活广场斜对面200109	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58714	30.448844	51.150.200.109	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.894	\N	\N	\N	\N	f	\N
a7afd7a8-3060-418f-8350-c1022ac59482	DX中迪-桃园路右205014	DX中迪-桃园路右205014	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603354	30.452219	51.150.205.14	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.896	\N	\N	\N	\N	f	\N
9e4a1960-e24b-4901-a3fb-619749f39354	DX中迪-桃园路右R205014	DX中迪-桃园路右R205014	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603354	30.452219	51.150.205.14	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.897	\N	\N	\N	\N	f	\N
72cf82c5-2f51-47e9-b14c-fe0ac201525c	DX中迪-桃园路左205013	DX中迪-桃园路左205013	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603334	30.452229	51.150.205.13	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.899	\N	\N	\N	\N	f	\N
06172ea5-d8ec-4bab-ac28-22bca9cb0ea9	DX中迪-桃园路左R205013	DX中迪-桃园路左R205013	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603334	30.452229	51.150.205.13	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.901	\N	\N	\N	\N	f	\N
07b6abea-c806-48fc-8e2f-15950673b532	DX市纪委大门左R205047	DX市纪委大门左R205047	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58516	30.442983	51.150.205.47	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:38.902	\N	\N	\N	\N	f	\N
49276250-02c1-478d-a6c1-1b770332fb08	DX三湾庙枣罗站前左202064	DX三湾庙枣罗站前左202064	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603644	30.444937	51.150.202.64	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.862	\N	\N	\N	\N	f	\N
a64fc330-3b78-4c22-b580-309df6b300cc	88158	动环路大龙环线1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6539969819737	30.51495795176638	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.776	2026-04-19 03:47:28.23	\N	\N	\N	\N	f	\N
04623a01-f9d3-4e64-a3a5-0f582cabd68d	88191	广花路与苟梭路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6142894523738	30.60489329816896	\N	MAINTENANCE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.986	2026-04-22 13:46:50.945	\N	\N	\N	\N	f	\N
595adf8a-fb0c-4a77-960b-fcda88dd0f1f	DX临港大市场二区广场左侧200107	DX临港大市场二区广场左侧200107	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.581665	30.45245	51.150.200.107	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.906	\N	\N	\N	\N	f	\N
417cbe2e-8072-4e19-b6cd-65fa7ba0e638	DX临港大道一深广大道十字229060	DX临港大道一深广大道十字229060	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.690021	30.46164	51.151.229.60	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.907	\N	\N	\N	\N	f	\N
e3122544-24f7-4d41-a982-7ab387176c32	DX临港大道裕民路口229046	DX临港大道裕民路口229046	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.694245	30.46925	51.151.229.46	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.908	\N	\N	\N	\N	f	\N
ddeb2a31-0060-4fdf-a1ae-855204930a44	DX临港市场大门207134	DX临港市场大门207134	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.582667	30.452225	51.150.207.134	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.91	\N	\N	\N	\N	f	\N
a2adc4be-cc05-4928-bf9f-1020313b8639	DX义乌小商品城202067	DX义乌小商品城202067	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.584001	30.450755	51.150.202.67	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.911	\N	\N	\N	\N	f	\N
7eb6f1cb-b4c9-4e4b-b9e2-e81d6994b7f9	DX乔园大酒店门口230013	DX乔园大酒店门口230013	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.846994	30.496962	51.151.230.13	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.912	\N	\N	\N	\N	f	\N
d07efea5-f01b-4ce7-a22a-1d89f2f3817b	DX二孵化器大门230165	DX二孵化器大门230165	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.669224	30.468553	51.151.230.165	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.913	\N	\N	\N	\N	f	\N
70c7b7c9-c739-40b2-80b6-37b1139c2cfc	DX二孵化器管委会230166	DX二孵化器管委会230166	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.6686	30.469552	51.151.230.166	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.915	\N	\N	\N	\N	f	\N
969df20b-2fb6-492b-af88-eb10325e0c8b	DX二孵化器管委会230167	DX二孵化器管委会230167	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.6686	30.46955	51.151.230.167	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.916	\N	\N	\N	\N	f	\N
fd0608f7-35c5-47b6-9638-f685dffb2f4e	DX二期安置房大门230154	DX二期安置房大门230154	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.667372	30.472163	51.151.230.154	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.917	\N	\N	\N	\N	f	\N
6d82e989-bd47-4704-a161-893c60557703	DX云朵朵幼儿园202028	DX云朵朵幼儿园202028	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.6112	30.440108	51.150.202.28	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.919	\N	\N	\N	\N	f	\N
aa33b87b-c3c7-46ea-aa53-ea132d5c06d2	DX云朵朵幼儿园202029	DX云朵朵幼儿园202029	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61122	30.440128	51.150.202.29	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.92	\N	\N	\N	\N	f	\N
168de0ac-a087-4745-b448-8fa67f8c465d	DX五期安置房大门口230100	DX五期安置房大门口230100	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.676668	30.490837	51.151.230.100	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.922	\N	\N	\N	\N	f	\N
aed5eed3-b263-4e37-be4a-3d12e878ea35	DX代前路一华油路230025	DX代前路一华油路230025	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.853176	30.493948	51.151.230.25	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.923	\N	\N	\N	\N	f	\N
b29a0511-93ad-4372-af0d-60594e30dfd1	DX代前路一华油路230026	DX代前路一华油路230026	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.853176	30.493948	51.151.230.26	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.925	\N	\N	\N	\N	f	\N
d44cb4b6-7a06-4249-9e13-eafc887ddfd8	DX代前路一科塔大道230019	DX代前路一科塔大道230019	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.846206	30.496444	51.151.230.19	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.926	\N	\N	\N	\N	f	\N
664f0d64-9863-490b-ac61-b8b3e5d018d5	DX代前路一科塔大道230020	DX代前路一科塔大道230020	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.846206	30.496444	51.151.230.20	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.928	\N	\N	\N	\N	f	\N
4864dc09-5c20-405c-b14f-637b97b362fc	DX会展中心200096	DX会展中心200096	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59325	30.453231	51.150.200.96	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.929	\N	\N	\N	\N	f	\N
cd4e9d0e-702c-42c8-b145-4135ff01310a	DX会展中心200096-2	DX会展中心200096-2	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59325	30.453231	51.150.200.96	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.93	\N	\N	\N	\N	f	\N
43e1ff6b-a80c-49ce-b3f1-f17d3cdf728a	DX会展中心200096-3	DX会展中心200096-3	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59325	30.453231	51.150.200.96	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.932	\N	\N	\N	\N	f	\N
5b099f71-5772-48c4-be02-560873fbdde6	DX信用社230037	DX信用社230037	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.698268	30.50454	51.151.230.37	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.933	\N	\N	\N	\N	f	\N
e00cbd6e-9349-40de-a0b2-106aee417022	DX信用社230038	DX信用社230038	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.698268	30.50454	51.151.230.38	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.934	\N	\N	\N	\N	f	\N
67aea725-e9cb-4f41-9ac9-5dccac627b87	DX健民东路-严家院L205097	DX健民东路-严家院L205097	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.590819	30.442679	51.150.205.97	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.936	\N	\N	\N	\N	f	\N
cd9d58a6-1a5d-4f08-a7ab-39f0195b2709	DX健民东路-严家院R205097	DX健民东路-严家院R205097	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.590819	30.442679	51.150.205.97	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.937	\N	\N	\N	\N	f	\N
f381dccd-f359-4f3b-a277-fb9bdbc19834	DX光正实验学校门口205130	DX光正实验学校门口205130	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59394	30.457181	51.150.205.130	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.938	\N	\N	\N	\N	f	\N
1d4007af-dfd2-451a-a76c-90e22ca75e09	DX全民水库管理处204107	DX全民水库管理处204107	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624158	30.448519	51.150.204.107	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.94	\N	\N	\N	\N	f	\N
1c81d37d-b150-4b71-98cc-7792e3173cc1	DX全民水库管理处204108	DX全民水库管理处204108	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624138	30.448519	51.150.204.108	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.941	\N	\N	\N	\N	f	\N
803c660c-840f-4973-8320-bf2415aa7e24	DX临港大市场三区广场左侧200108	DX临港大市场三区广场左侧200108	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.584011	30.450667	51.150.200.108	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.904	\N	\N	\N	\N	f	\N
183b8ce4-74e6-4b9c-a600-d75badfad10f	88172	广花路与兴平镇路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6368603555837	30.64897819564685	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.864	2026-04-19 03:47:28.333	\N	\N	\N	\N	f	\N
296f1c68-c7aa-4a57-8e4b-920e20cfe5e4	DX公交总站公交站R202185	DX公交总站公交站R202185	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596911	30.448689	51.150.202.185	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.944	\N	\N	\N	\N	f	\N
20b04127-8bba-4c2b-b8da-00d14f51b671	DX公安分局大门外230095	DX公安分局大门外230095	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.670406	30.467228	51.151.230.95	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.945	\N	\N	\N	\N	f	\N
8ad2de62-c2f1-49f6-9c55-c4c04f12563f	DX公安分局大门外230096	DX公安分局大门外230096	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.670406	30.467228	51.151.230.96	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.947	\N	\N	\N	\N	f	\N
7663de8f-c8e9-42df-bd6a-1b113a2b38da	DX凤凰大道桃李湖滨入口207169	DX凤凰大道桃李湖滨入口207169	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.651522	30.436337	51.150.207.169	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.948	\N	\N	\N	\N	f	\N
68681309-6707-4424-afd4-47965625d204	DX凤凰大道桃李湖滨入口R207169	DX凤凰大道桃李湖滨入口R207169	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.651522	30.436337	51.150.207.169	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.95	\N	\N	\N	\N	f	\N
e3566fac-4e3f-4b31-9e96-e6369f0da50c	DX凯丽滨江大门对面230087	DX凯丽滨江大门对面230087	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664353	30.481175	51.151.230.87	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.951	\N	\N	\N	\N	f	\N
8cdb647a-d7dd-43fc-a4df-e4d67e1af42c	DX凯丽滨江大门对面230088	DX凯丽滨江大门对面230088	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664353	30.481175	51.151.230.88	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.954	\N	\N	\N	\N	f	\N
77983219-a4e1-4435-b2e7-c2d4d0590199	DX刘家祠街物流公司对面201092	DX刘家祠街物流公司对面201092	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.589072	30.447354	51.150.201.92	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.955	\N	\N	\N	\N	f	\N
3a66cde2-ba0e-42c4-ad1a-3e84090813b9	DX刘家祠街盈科路口202056	DX刘家祠街盈科路口202056	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.589989	30.447631	51.150.202.56	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.957	\N	\N	\N	\N	f	\N
b9f09f2a-58b9-4cb3-ba2a-9397a43a045e	DX刘家祠街盈科路口202057	DX刘家祠街盈科路口202057	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59007	30.448211	51.150.202.57	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.958	\N	\N	\N	\N	f	\N
6b6c8f56-7d5a-487b-9621-2b7f65394284	DX刘家祠街盈科路口202058	DX刘家祠街盈科路口202058	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.590319	30.447821	51.150.202.58	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.96	\N	\N	\N	\N	f	\N
86ecb798-116b-470e-af32-2594d7735601	DX刘家院-天龙中街L205107	DX刘家院-天龙中街L205107	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.591029	30.443259	51.150.205.107	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.961	\N	\N	\N	\N	f	\N
af77cbaa-de01-44fd-a1d5-98692e5cff35	DX刘家院-天龙中街R205108	DX刘家院-天龙中街R205108	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.589149	30.44317	51.150.205.108	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.962	\N	\N	\N	\N	f	\N
1a0f43ad-f37f-4fe2-a36c-f0b0d0ab7311	DX加油站-广安南右202048	DX加油站-广安南右202048	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59793	30.441867	51.150.202.48	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.964	\N	\N	\N	\N	f	\N
975367ec-f0ce-41a7-ab55-99a4f9930d0a	DX加油站-未来城右205035	DX加油站-未来城右205035	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59775	30.443107	51.150.205.35	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.965	\N	\N	\N	\N	f	\N
7d4780da-1b0a-44a2-a6e7-88b45d5d377c	DX加油站-未来城右R205035	DX加油站-未来城右R205035	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59775	30.443107	51.150.205.35	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.967	\N	\N	\N	\N	f	\N
11ae7d83-66d1-4322-967b-1dee0397f7d1	DX加油站-未来城左205034	DX加油站-未来城左205034	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59765	30.443097	51.150.205.34	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.968	\N	\N	\N	\N	f	\N
8279225a-842f-43ef-a7b3-f65bdca3b2c7	DX加油站-未来城左R205034	DX加油站-未来城左R205034	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59765	30.443097	51.150.205.34	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.969	\N	\N	\N	\N	f	\N
b1f733c7-2a92-4619-9c04-75aa20da04b1	DX加油站-物流右202046	DX加油站-物流右202046	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59725	30.442277	51.150.202.46	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.971	\N	\N	\N	\N	f	\N
179aa938-9519-41ec-ad88-b71045f29f0e	DX加油站-物流左202047	DX加油站-物流左202047	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59716	30.442007	51.150.202.47	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.972	\N	\N	\N	\N	f	\N
d2693ba1-68f0-4954-afa7-dc32e93d19ea	DX加油站广安南左202202	DX加油站广安南左202202	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598151	30.442027	51.150.202.202	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.974	\N	\N	\N	\N	f	\N
c0552694-21b5-4875-81b7-3d292a0b8491	DX华油路LNG加气站230200	DX华油路LNG加气站230200	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.832256	30.477836	51.151.230.200	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.975	\N	\N	\N	\N	f	\N
e12a1372-51b9-4a9b-af92-dbcab5722eca	DX华油路一东西次干道230016	DX华油路一东西次干道230016	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.855833	30.497814	51.151.230.16	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.977	\N	\N	\N	\N	f	\N
589c2366-7640-4b77-a6fc-7e1359b5ecbf	DX华油路一东西次干道230021	DX华油路一东西次干道230021	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.855833	30.497814	51.151.230.21	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.978	\N	\N	\N	\N	f	\N
422e6a0c-2ca0-4352-b5df-a374b8a8510f	DX华油路华油公司230017	DX华油路华油公司230017	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.856793	30.498941	51.151.230.17	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.979	\N	\N	\N	\N	f	\N
9496bf54-a585-48a0-accf-b977f9925386	DX华油路华油公司230018	DX华油路华油公司230018	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.856793	30.498941	51.151.230.18	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.981	\N	\N	\N	\N	f	\N
aa1baaf7-0256-4097-982b-8c1c7ce71f04	DX公交总站公交站202186	DX公交总站公交站202186	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596911	30.448689	51.150.202.186	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:38.943	\N	\N	\N	\N	f	\N
bf8728da-62aa-4979-bda0-ff585f7c0bb4	88006	阿里巴巴门口加挂天网人脸1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6275957401716	30.46247974398844	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.949	2026-04-19 03:47:28.436	\N	\N	\N	\N	f	\N
881443da-2de8-47e5-8591-55896ea492cf	88049	协兴福兴锦苑大门斜对面路口\n人脸两个 方向看派出所和弗手西街	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6394127445647	30.53242846456439	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.72	2026-04-19 03:47:28.163	\N	\N	\N	\N	f	\N
503235b2-1b83-46cd-be02-f9ea471981b1	88123	民主村新增球机一个 004	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.5466919674448	30.5160768775883	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.772	2026-04-19 03:47:28.225	\N	\N	\N	\N	f	\N
591b8d4c-8c83-46bb-9a7d-820680f65a17	88096	宏志大道承平盛世四期球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6597934402264	30.45150578530007	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.799	2026-04-19 03:47:28.257	\N	\N	\N	\N	f	\N
877c261c-07a1-4c5e-9361-130c55b962f3	88195	广花路白阳村路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6200776162124	30.56284340672757	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.86	2026-04-19 03:47:28.328	\N	\N	\N	\N	f	\N
a0a5c38e-d8a1-4886-8557-cb3b27b0389f	88171	广花路井河兴平交界处1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6631723298769	30.67222639349115	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.866	2026-04-19 03:47:28.335	\N	\N	\N	\N	f	\N
4b6d3e3a-8306-4efc-b1b3-1e9331886fc1	88015	球机1个建材市场靠中桥门	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6375037823532	30.45411255071181	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.945	2026-04-19 03:47:28.431	\N	\N	\N	\N	f	\N
0af25fb2-e431-4041-bb03-7bf241ae2928	88173	广花路悦来镇路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6113343458316	30.62512401147838	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.988	2026-04-19 03:47:28.479	\N	\N	\N	\N	f	\N
001a7c4a-4bf5-41ce-adc8-2d97bad787df	88224	青网科技园路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6686118770823	30.42144227012141	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.032	2026-04-19 03:47:28.527	\N	\N	\N	\N	f	\N
d2eb78fb-60a7-4aed-b115-9551187d9b04	88225	官胜派出所对面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6687633520056	30.42226673279963	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.034	2026-04-19 03:47:28.529	\N	\N	\N	\N	f	\N
b20e74f6-301f-4d86-933c-92d7455f72bf	88226	奥体中心后三叉路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6700952822495	30.42542993744497	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.036	2026-04-19 03:47:28.531	\N	\N	\N	\N	f	\N
f1d2c120-da04-4cce-b6b4-8ea92cb0eafd	88227	官盛湖公园门口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6746809711423	30.43773741759397	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.038	2026-04-19 03:47:28.534	\N	\N	\N	\N	f	\N
ec67e32f-b8d0-4c12-864d-24c7febc5128	88228	官盛湖旁	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6807799762087	30.4340021915614	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.04	2026-04-19 03:47:28.536	\N	\N	\N	\N	f	\N
bf76277b-f35b-40ff-b10a-ecd26f842b05	88229	广华大道路口1	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6846707280231	30.43101987349446	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.042	2026-04-19 03:47:28.538	\N	\N	\N	\N	f	\N
a1da1a73-6f19-4b5d-9d34-9429e2b0bc53	88230	广华大道路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6843077282414	30.43129125188288	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.044	2026-04-19 03:47:28.54	\N	\N	\N	\N	f	\N
c012a03a-7d28-486e-b2e8-4d19d136fb48	DX华泰医院体检中心230101	DX华泰医院体检中心230101	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.676449	30.485903	51.151.230.101	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.984	\N	\N	\N	\N	f	\N
bb154ee9-e8f4-46a8-b7c2-bbe863a92fa6	DX华泰医院体检中心230102	DX华泰医院体检中心230102	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.676449	30.485903	51.151.230.102	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.985	\N	\N	\N	\N	f	\N
67b2906f-3f7a-43b5-86c8-6dcc0b5e8732	DX华泰国际医院北门230103	DX华泰国际医院北门230103	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674197	30.488193	51.151.230.103	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.986	\N	\N	\N	\N	f	\N
8dd394fc-c470-4442-8973-faf54181053c	DX华泰国际医院北门230104	DX华泰国际医院北门230104	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674197	30.488193	51.151.230.104	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.988	\N	\N	\N	\N	f	\N
7bf8ed48-39b5-43b8-8579-5579a458dfc4	DX华泰国际医院北门R230103	DX华泰国际医院北门R230103	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674197	30.488193	51.151.230.103	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.989	\N	\N	\N	\N	f	\N
c4708897-96df-4eca-8a87-317ed63e1374	DX华泰国际医院北门R230104	DX华泰国际医院北门R230104	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674197	30.488193	51.151.230.104	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.991	\N	\N	\N	\N	f	\N
09eb4156-fb24-4168-8b99-b91b1b41a65c	DX华泰国际医院大门外230105	DX华泰国际医院大门外230105	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.67363	30.485763	51.151.230.105	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.992	\N	\N	\N	\N	f	\N
e7a676a1-226a-456f-baea-142176a37e8e	DX华泰国际医院大门外230106	DX华泰国际医院大门外230106	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.67363	30.485763	51.151.230.106	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.993	\N	\N	\N	\N	f	\N
badb77ac-4586-426b-9e4e-25b49bd96ac0	DX华珂水景城上行铺路207100	DX华珂水景城上行铺路207100	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617342	30.463951	51.150.207.100	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.995	\N	\N	\N	\N	f	\N
b6245a36-00fc-4186-866e-5edf6a274216	DX华美立家停车场出入口200095	DX华美立家停车场出入口200095	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.602909	30.440246	51.150.200.95	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.996	\N	\N	\N	\N	f	\N
745d8753-8cd4-4bec-b28e-d90f462fb4fd	DX华美立家公交站202038	DX华美立家公交站202038	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600652	30.440946	51.150.202.38	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.997	\N	\N	\N	\N	f	\N
d7d80750-ed9b-4a57-b37c-e0ef082b29a5	DX华美立家公交站202039	DX华美立家公交站202039	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600632	30.440926	51.150.202.39	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.999	\N	\N	\N	\N	f	\N
c8dfcfc1-9e54-40da-b4e6-3461e998fe68	DX华美立家公交站R202038	DX华美立家公交站R202038	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600652	30.440946	51.150.202.38	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39	\N	\N	\N	\N	f	\N
f59f4ee1-4e69-4a97-bd17-ec3e941b4d29	DX华油路消防大队230005	DX华油路消防大队230005	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.848571	30.487568	51.151.230.5	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:38.982	\N	\N	\N	\N	f	\N
091794dc-6653-420b-85f8-e798bac21e6c	88020	龙城名都外球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6357785387807	30.47729722503006	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.688	2026-04-19 03:47:28.113	\N	\N	\N	\N	f	\N
5ad7e7cc-e030-44a7-9297-9ff4b74e69d8	88021	建华路16号人脸2个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6389474204028	30.47861084502672	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.691	2026-04-19 03:47:28.115	\N	\N	\N	\N	f	\N
ce8841ff-f071-47ef-8081-e471ff2ef15a	88111	翠福街12号	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6391809606734	30.47903328466331	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.693	2026-04-19 03:47:28.117	\N	\N	\N	\N	f	\N
af58ee51-9705-495f-990c-2c63e47f9a00	88054	洪州大道农业银行门口人脸抓拍两个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6417769285364	30.48121159210485	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.696	2026-04-19 03:47:28.12	\N	\N	\N	\N	f	\N
eeb6f84e-9871-4ec3-8960-76c88d7a6b9e	88053	山水印象B区外球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6324923347541	30.4851612553743	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.698	2026-04-19 03:47:28.122	\N	\N	\N	\N	f	\N
a64a63f5-2c80-4ee6-8744-d0b3cc537b4e	88058	花园路 球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6478336136663	30.50241891183149	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.7	2026-04-19 03:47:28.124	\N	\N	\N	\N	f	\N
1ec3dbe2-f400-4f7c-8ad9-1cbe8e552dfa	88106	市民广场后体育馆篮球场路边人脸2个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6262498237915	30.46985427338175	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.702	2026-04-19 03:47:28.127	\N	\N	\N	\N	f	\N
e43b155d-bbdd-4cd4-9bf3-091ff2f20496	88067	西溪水岸门口人脸2个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6229155609774	30.45794311029704	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.704	2026-04-19 03:47:28.13	\N	\N	\N	\N	f	\N
eb683468-f492-426e-80ad-1cb2081d5665	88065	人脸2个金福加油站对面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.630039540455	30.46772173387243	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.706	2026-04-19 03:47:28.132	\N	\N	\N	\N	f	\N
018e666c-700a-4f8b-98f9-a276332b70f7	88041	协兴便民服务中心外	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6492034939156	30.52664953979115	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.708	2026-04-19 03:47:28.135	\N	\N	\N	\N	f	\N
ecb28bbc-231d-4330-a50f-f0a4aa536d61	88043	协兴球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6432842043708	30.52674527051711	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.71	2026-04-19 03:47:28.138	\N	\N	\N	\N	f	\N
6c73d9a8-8189-4a8b-9fc4-947877130184	88046	协兴同兴路天和人家外球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6445432095321	30.52746841176123	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.712	2026-04-19 03:47:28.145	\N	\N	\N	\N	f	\N
6310b0a5-3e22-4218-8faa-2ab9d261f645	88045	协兴市场旁球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6421877115883	30.52753088757405	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.714	2026-04-19 03:47:28.149	\N	\N	\N	\N	f	\N
7bccb187-2e88-4a8e-a133-9aea6794a858	88044	协兴农贸市场	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6411303512606	30.52844163215687	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.716	2026-04-19 03:47:28.155	\N	\N	\N	\N	f	\N
9279ccda-1663-4eb2-acb3-989c657402e0	88048	协兴镇新华路128号	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6421006873044	30.53039567608767	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.718	2026-04-19 03:47:28.159	\N	\N	\N	\N	f	\N
b4c0ac59-e132-4779-b119-af14b72fa3c3	88051	球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.64049626809	30.53413555424268	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.722	2026-04-19 03:47:28.168	\N	\N	\N	\N	f	\N
1f394e0a-8cc1-47a5-b3a9-a487c1e6e44c	88125	球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6465058205385	30.54222027168742	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.725	2026-04-19 03:47:28.171	\N	\N	\N	\N	f	\N
44d55d51-b163-48c1-ae12-45edd311a6a4	88052	球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6414234830624	30.53602350888261	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.73	2026-04-19 03:47:28.174	\N	\N	\N	\N	f	\N
48ec7f81-7fd1-44ef-8582-ec0daa9d031f	88042	球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6499817761267	30.53209856459765	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.732	2026-04-19 03:47:28.177	\N	\N	\N	\N	f	\N
201e325e-89bc-41c7-a00f-ddb0ea9266d9	88132	球机1个 看湖面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6359016475666	30.49121322027621	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.734	2026-04-19 03:47:28.18	\N	\N	\N	\N	f	\N
f9af4020-0944-4644-81f5-95a4eef33dc1	88040	安置房和学校路口一球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6386210259966	30.50019945241749	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.735	2026-04-19 03:47:28.184	\N	\N	\N	\N	f	\N
dc921942-1507-4e65-84b7-1fb2401ecb10	88061	通江一路公园对面球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6623763973643	30.45046324468529	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.738	2026-04-19 03:47:28.187	\N	\N	\N	\N	f	\N
3754200b-622e-4bf4-8561-5d8785454987	88101	德胜雅苑北门球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6667877655229	30.45346717773825	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.74	2026-04-19 03:47:28.189	\N	\N	\N	\N	f	\N
7db08459-4b57-469e-ba00-5850304b6276	88075	四幼对面球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6337983666938	30.44293506070189	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.742	2026-04-19 03:47:28.191	\N	\N	\N	\N	f	\N
44898bd2-2906-4f0b-9c0c-1fda29030402	88105	莲塘湾友谊中学球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6537695887625	30.45318955084743	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.744	2026-04-19 03:47:28.194	\N	\N	\N	\N	f	\N
11a85d35-bf62-468c-841c-d0dbe622c6a2	88120	城市体育公园球机1	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6595814662953	30.44498383782785	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.746	2026-04-19 03:47:28.196	\N	\N	\N	\N	f	\N
7c56cfd2-eea1-4c84-81de-84d3b75ce801	88080	第七幼儿园 门口马路中间 立杆球机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6628852712043	30.44203717729737	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.747	2026-04-19 03:47:28.198	\N	\N	\N	\N	f	\N
a851b80f-e6b0-4d53-9b6f-a06121ecc317	88016	第七幼儿园 门口马路走到口 和皂角路 交叉路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6603614088344	30.44230662056681	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.749	2026-04-19 03:47:28.201	\N	\N	\N	\N	f	\N
b43aed71-52ca-4d2e-bfcd-ea57914d248c	88039	内塔路 名门公馆车库出入口对面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6717072392317	30.44840125351235	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.751	2026-04-19 03:47:28.204	\N	\N	\N	\N	f	\N
ab233000-0fa7-4d51-8e7c-94953ec46e20	88102	久玺城与加德学校中间马路 加德内馆对面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6700226971781	30.45157582102479	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.753	2026-04-19 03:47:28.206	\N	\N	\N	\N	f	\N
3c2cd1ef-25ef-4d4d-bf13-ea9b12fb6497	88002	学府路 锦绣山河出入口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6575401085384	30.46305461447131	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.755	2026-04-19 03:47:28.208	\N	\N	\N	\N	f	\N
d553c70e-35db-4029-9938-7b366e7abe78	88140	农安乡球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.5691214040829	30.52393723621405	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.759	2026-04-19 03:47:28.211	\N	\N	\N	\N	f	\N
55df8a0c-d90f-4178-bfb2-10cdcb11899d	88124	农安乡球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.5668001691646	30.52416874773568	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.761	2026-04-19 03:47:28.213	\N	\N	\N	\N	f	\N
9c095c26-7a68-42ab-a76e-a490d0663275	88099	农安乡球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.5636684261563	30.52625140065679	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.763	2026-04-19 03:47:28.215	\N	\N	\N	\N	f	\N
c3df49e3-8929-4766-ad3a-f920d5537f58	88180	广恒路苟梭路路口2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7751806833957	30.62254712596225	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.765	2026-04-19 03:47:28.218	\N	\N	\N	\N	f	\N
e8d13c9f-e15b-4f33-81f0-0b71edb76abf	88131	葫芦岛新增点位002	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6243090511765	30.47818762027573	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.77	2026-04-19 03:47:28.223	\N	\N	\N	\N	f	\N
bb8a7db7-3ffc-4425-ace0-7f1ded35f29c	88056	龙马广场菜鸟驿站门口 新增球机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6408396775132	30.47924769673285	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.682	2026-04-19 03:47:28.107	\N	\N	\N	\N	f	\N
ebca6409-bced-4757-beb3-c92ad99cdfc5	88157	东环线与广恒路交界1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6570587773168	30.52707608865589	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.779	2026-04-19 03:47:28.232	\N	\N	\N	\N	f	\N
29cfd5d5-765a-4851-97d4-a18c73a546a3	88176	大安至东岳1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6902520092167	30.60312621186802	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.78	2026-04-19 03:47:28.235	\N	\N	\N	\N	f	\N
11c164bc-4ec8-44ef-8e1f-e62ef2738f65	88057	广安区应急中心	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6476301574277	30.48684413282718	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.782	2026-04-19 03:47:28.237	\N	\N	\N	\N	f	\N
8186ac4b-8592-4595-8720-54080e153e6b	88036	城北综合市场	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6468668997542	30.48042615145694	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.785	2026-04-19 03:47:28.24	\N	\N	\N	\N	f	\N
4b8caa10-cb13-4b4b-ba75-f4c53f4b5a2d	88189	苟梭路与崇马路口2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6610480736094	30.60077936674512	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.787	2026-04-19 03:47:28.242	\N	\N	\N	\N	f	\N
a9f4ac0b-2cf8-42b4-a5cb-028d78b4bb5e	88025	邓家码头球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6584601983986	30.48951633849662	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.789	2026-04-19 03:47:28.244	\N	\N	\N	\N	f	\N
86d52bbe-bf8e-43e7-9102-5509be33ba35	88129	渠江洗澡那里球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6517381508665	30.4984751908044	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.791	2026-04-19 03:47:28.247	\N	\N	\N	\N	f	\N
f1cb352d-0a8b-4fa8-aecd-b6620cd7139a	88078	球机1个 文庙门口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6369836114132	30.46954676152505	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.793	2026-04-19 03:47:28.25	\N	\N	\N	\N	f	\N
3c4c4c1e-ba42-4203-8fe2-5b52a2a95147	88062	御江华庭大门梯步旁	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6400100727863	30.46713430548219	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.795	2026-04-19 03:47:28.252	\N	\N	\N	\N	f	\N
9f802c1e-de97-410d-8fb3-e3030158696a	88135	人脸2个建民集团菜市场	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6459586821271	30.48009863119507	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.797	2026-04-19 03:47:28.254	\N	\N	\N	\N	f	\N
dc6e1322-e639-4e10-b483-674c10749237	88128	宏志大道金安御景球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6602286520663	30.45208071373776	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.801	2026-04-19 03:47:28.259	\N	\N	\N	\N	f	\N
bd799563-59a3-4123-afab-0543d15f8b63	88076	通江一路德胜雅苑人脸2个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6656255790493	30.45416517227087	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.803	2026-04-19 03:47:28.261	\N	\N	\N	\N	f	\N
dd53ff34-b5c2-4196-a086-27b1035943ff	88073	神龙山加油站靠公园球机2个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6453712890892	30.44774445323705	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.806	2026-04-19 03:47:28.264	\N	\N	\N	\N	f	\N
31580fb7-6b65-4d6f-90f7-886738e01d31	88087	凌云东路 环宇广场路边	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6693555399535	30.44697444908104	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.808	2026-04-19 03:47:28.267	\N	\N	\N	\N	f	\N
ab0f3f01-eaf3-4650-8806-cb4f0a64a3f6	88112	东南片区 华美立家后面 皂角路	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6707087921303	30.4381239414426	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.81	2026-04-19 03:47:28.27	\N	\N	\N	\N	f	\N
7bf98e73-4b70-4bd0-944d-7ea1be14c3db	88037	外塔路 好想来门口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6727250554448	30.44753998482091	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.812	2026-04-19 03:47:28.272	\N	\N	\N	\N	f	\N
0ae63354-a1ad-4fd2-946b-cca7c97cb66b	88082	官盛春天5号门对面 立杆球机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6759301051629	30.4474390743773	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.814	2026-04-19 03:47:28.276	\N	\N	\N	\N	f	\N
17576db0-ca11-47e8-830e-2a09f7e9e0a4	88081	学府路二段 官盛春天三号门对面 天空院子门口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6795333392519	30.44817912190904	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.816	2026-04-19 03:47:28.278	\N	\N	\N	\N	f	\N
0389bc01-37d0-48c5-a985-062e1da394ab	88119	通江4路 爱众江景幼儿园上面路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6815610234811	30.44758183074581	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.818	2026-04-19 03:47:28.281	\N	\N	\N	\N	f	\N
a045835a-6161-47c0-8881-f34df6859ae3	88100	深广江湾 揽境 儿童玩耍设施上面 侧门 门口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6742556465294	30.45187594907659	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.82	2026-04-19 03:47:28.283	\N	\N	\N	\N	f	\N
bdb707d5-1e12-4f40-bab9-44f909f6679b	88085	江语茶府门口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6756353468159	30.44865080214168	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.822	2026-04-19 03:47:28.286	\N	\N	\N	\N	f	\N
4bfe6e57-dc78-49f4-8888-4af3cf5a4888	88083	官盛春天 华亿购物超市门口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6764516596367	30.44871637590919	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.824	2026-04-19 03:47:28.288	\N	\N	\N	\N	f	\N
a017625a-55bb-464e-9d9b-aefc020d17be	88127	学府路468号 久玺城1号门车库出入口旁 中广悦府大门对面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.671273350766	30.4537817339036	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.827	2026-04-19 03:47:28.291	\N	\N	\N	\N	f	\N
40800c53-20d3-4415-b8a8-bbf49464203f	88089	广职院 美食城旁边停车场下面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6692923507912	30.46292826111418	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.829	2026-04-19 03:47:28.293	\N	\N	\N	\N	f	\N
2ff36ace-b5fe-40bf-bbd4-ee1991b706e1	88090	广职院 金爪爪下面马路	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6642665283177	30.46563452312039	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.831	2026-04-19 03:47:28.295	\N	\N	\N	\N	f	\N
2d6a3014-9195-4726-b12c-a34766c2f570	88091	滨江东路 白塔公园 公交车站旁	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6573167161358	30.46633605770522	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.833	2026-04-19 03:47:28.298	\N	\N	\N	\N	f	\N
43f50e04-0ebc-4342-a930-30c9ec09ff7c	88163	花桥自生火花路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6951992270996	30.80480870547044	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.835	2026-04-19 03:47:28.3	\N	\N	\N	\N	f	\N
63f8ffe5-8bd2-4c9f-8402-872b5a0407ee	88162	花桥318木料市场1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7010493628818	30.78455189105561	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.837	2026-04-19 03:47:28.302	\N	\N	\N	\N	f	\N
a1ab53ba-a005-4e6c-80c2-f5961741a1df	88166	花桥龙台交界处2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7362465306749	30.75443517039918	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.839	2026-04-19 03:47:28.305	\N	\N	\N	\N	f	\N
d0ef1856-a609-4aa1-a4e9-6bd803e3f4f5	88169	花桥井河交界处2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6928681675209	30.72986555322898	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.841	2026-04-19 03:47:28.307	\N	\N	\N	\N	f	\N
c47b2dc0-dbf4-48b6-8b3b-b8e21fa11389	88161	龙台肖溪交界处2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.8262634009427	30.72985597761584	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.843	2026-04-19 03:47:28.309	\N	\N	\N	\N	f	\N
0e591e9c-e830-4ec2-8147-c243448c3255	88151	肖溪边路口2个枪	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.899189998906	30.70707093597325	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.845	2026-04-19 03:47:28.312	\N	\N	\N	\N	f	\N
7cba8d3d-4447-4525-a04f-4e1cc01bb3f6	88179	广恒路石笋恒升交界2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7773417650877	30.66236340902532	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.847	2026-04-19 03:47:28.314	\N	\N	\N	\N	f	\N
f57f9cf4-c76e-4c58-be59-3cd67890ddee	88199	白市肖溪三叉路口抱杆001	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.850297854975	30.62774272960929	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.852	2026-04-19 03:47:28.319	\N	\N	\N	\N	f	\N
bb8a0706-9f48-4870-bcd9-16ab832d1cbc	88201	白市金柚广场001	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.8553098191469	30.63149668516402	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.854	2026-04-19 03:47:28.321	\N	\N	\N	\N	f	\N
a702814f-67a1-40ba-8e6f-3f5057d92330	88200	白市镇政府外岔路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.8576880747093	29.99721114677947	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.856	2026-04-19 03:47:28.323	\N	\N	\N	\N	f	\N
b8bbd765-cd9e-4799-8abe-ba2f67579f43	88205	龙台镇中心广场入口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7854793613499	30.74008143795438	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.858	2026-04-19 03:47:28.326	\N	\N	\N	\N	f	\N
1d931577-5418-4173-b76b-5b03155e1c12	88196	大龙镇二环路口2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6551862292196	30.56586487744794	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.774	2026-04-19 03:47:28.227	\N	\N	\N	\N	f	\N
7aada457-d0a8-4e9a-96d3-b12c5344e962	88168	广花路花桥进场口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6953426359541	30.77369235908306	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.868	2026-04-19 03:47:28.338	\N	\N	\N	\N	f	\N
7d212f7e-ff08-4003-8f44-73608ac06f2e	88178	广恒路恒升进场路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7770988800497	30.67861594630095	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.87	2026-04-19 03:47:28.34	\N	\N	\N	\N	f	\N
9ae0e5c6-3fc5-4d2b-9a3a-ea3ef0e26fd2	88204	龙台镇龙腾街143号	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.785749018928	30.73719168644812	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.872	2026-04-19 03:47:28.342	\N	\N	\N	\N	f	\N
72123d56-8f8e-45c0-b05a-b2257059dee2	88202	肖溪转盘路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.8849938416742	30.69266113379265	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.874	2026-04-19 03:47:28.346	\N	\N	\N	\N	f	\N
2f63edb3-f8ae-4c55-ab1e-1a71c530d3d0	88175	出东岳1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7148150711731	30.65102388456187	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.876	2026-04-19 03:47:28.352	\N	\N	\N	\N	f	\N
8f9bda90-72f7-4015-8086-b84b1d178d15	88155	苟梭路白马岔路口1球机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.8178741912296	30.60471844006275	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.878	2026-04-19 03:47:28.355	\N	\N	\N	\N	f	\N
c018055d-1ce7-416a-8ceb-79ae2caa0bff	88210	苟梭路石笋镇岔路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7809221919142	30.61024620952176	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.881	2026-04-19 03:47:28.358	\N	\N	\N	\N	f	\N
7f1f489a-0392-4028-a18c-0c12bbd5488d	165	花桥318木料市场1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.697632967614	30.82440065873218	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.883	2026-04-19 03:47:28.361	\N	\N	\N	\N	f	\N
567181c0-20ff-44b9-ba10-920458252ba8	88209	球机1个理工大学大门对面三叉路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6789828055535	30.42440379017753	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.885	2026-04-19 03:47:28.364	\N	\N	\N	\N	f	\N
ffbb636c-8758-42c5-9e25-08b53e687edf	88071	民主村新增球机一个 003	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.543588164366	30.52252211860632	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.887	2026-04-19 03:47:28.366	\N	\N	\N	\N	f	\N
480e39f6-82c3-4883-b8e1-c58c47c6edbf	88012	浓溪球机一个 加挂	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.602673847284	30.52372998229823	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.889	2026-04-19 03:47:28.369	\N	\N	\N	\N	f	\N
4a1f5df9-86d7-4d87-910d-135b9dc99ae7	88013	浓溪龙泉新城小区内新增球机2个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6035134708506	30.52504446044172	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.891	2026-04-19 03:47:28.371	\N	\N	\N	\N	f	\N
4c1ff326-2ed4-4824-9e4d-9d09998a848f	88063	御江华庭 8栋门口 增加球机一个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6411435814257	30.46644375292622	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.893	2026-04-19 03:47:28.374	\N	\N	\N	\N	f	\N
817586eb-d457-429a-9623-9e7e5e5aa2d4	88114	龙马市场门口 增加人脸一个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.641073211615	30.47934105926435	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.895	2026-04-19 03:47:28.376	\N	\N	\N	\N	f	\N
e06ac0a4-749b-4cc0-870e-9b5c71f5fbcd	88113	龙马菜市场新增球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6405540494639	30.47950735645993	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.897	2026-04-19 03:47:28.378	\N	\N	\N	\N	f	\N
aea85ff1-3c29-4181-8d25-d79a2ad1d16f	88009	中国四川省广安市广安区长堰街	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6243509052735	30.44180750807645	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.899	2026-04-19 03:47:28.381	\N	\N	\N	\N	f	\N
aed7f8f2-a418-4656-a94b-2d3bcd2c4100	88029	中国四川省广安市广安区滨江东路（滨江公园）	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6633860879854	30.4653848275576	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.901	2026-04-19 03:47:28.383	\N	\N	\N	\N	f	\N
ce61fe48-ee32-40ee-a9d2-89608d5967ea	88150	广恒路口1个枪机（抱杆2.5米支臂）	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6570889102079	30.52793141453163	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.904	2026-04-19 03:47:28.385	\N	\N	\N	\N	f	\N
e545b2ec-6551-48e0-b687-8b24320cb29e	88187	广恒路大安路口2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.704456739318	30.59111008990693	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.906	2026-04-19 03:47:28.387	\N	\N	\N	\N	f	\N
46949290-0396-48f3-841e-63f289b52016	88184	广恒路与二环线路口2个枪机1个球机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6783892399698	30.54663835664602	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.908	2026-04-19 03:47:28.39	\N	\N	\N	\N	f	\N
27f39147-a406-4ccd-8ff9-b54d2cb5967a	88110	福泽花园球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6382037548808	30.47796864530257	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.91	2026-04-19 03:47:28.392	\N	\N	\N	\N	f	\N
acbf632c-cc79-4799-8fac-c8961abd113b	88026	浦东广场抱天网杆球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6430622723636	30.47107178405752	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.912	2026-04-19 03:47:28.394	\N	\N	\N	\N	f	\N
20c21efb-53e3-4dee-bc0e-7cf4568fac81	88007	河边香江国际娱乐会所门口抱天网杆人脸2个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6505871160407	30.48035317788626	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.914	2026-04-19 03:47:28.397	\N	\N	\N	\N	f	\N
7050c1ed-4703-4a1a-a632-d5913e1aa655	88117	渠江北路建设路路口加挂人脸	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6450854177303	30.4772875134902	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.916	2026-04-19 03:47:28.399	\N	\N	\N	\N	f	\N
817f2804-8017-4a8a-85a9-aa5b0faaac32	88149	龙马菜市场入口1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6401832572715	30.48016000365089	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.918	2026-04-19 03:47:28.401	\N	\N	\N	\N	f	\N
fa17fbf5-2676-40ea-acc6-87f47b5cd87f	88004	五福农贸市场球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6261467253846	30.45474833717727	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.92	2026-04-19 03:47:28.404	\N	\N	\N	\N	f	\N
5e9bcd5a-9359-4000-82d5-d88bd03778e0	88064	凉亭江景外停车场 球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6377549126615	30.46375030437288	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.922	2026-04-19 03:47:28.406	\N	\N	\N	\N	f	\N
9d63549e-321b-41cd-a3b7-f3120c0b236a	88023	世纪花园球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6471187017347	30.48350239214513	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.924	2026-04-19 03:47:28.408	\N	\N	\N	\N	f	\N
33227203-c7be-4109-8099-3a256329d31f	88035	建民菜市场内球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6459146272775	30.48093278898187	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.926	2026-04-19 03:47:28.41	\N	\N	\N	\N	f	\N
7d1e7fcb-c2ba-4678-a7f3-a68ba11bff23	88024	城北汽车站抱天网杆球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6495517183987	30.48365136808554	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.928	2026-04-19 03:47:28.413	\N	\N	\N	\N	f	\N
1c87681e-023a-414f-beab-8b1b2cf22f90	88116	城北汽车站对面加挂人脸	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6489021358853	30.48423446594255	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.93	2026-04-19 03:47:28.415	\N	\N	\N	\N	f	\N
23d4b297-4d31-4f3e-8b3f-2815a4932f2d	88115	抱天网杆人脸1个城北汽车站斜对面北辰大道77号门口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6485181716992	30.4840317860656	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.933	2026-04-19 03:47:28.417	\N	\N	\N	\N	f	\N
66fc24cc-0e8c-4d5f-a444-a8cb3e1be70d	88034	抱天网杆人脸1个民乐街13号院	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6488323923803	30.49122630309947	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.935	2026-04-19 03:47:28.419	\N	\N	\N	\N	f	\N
8ebd8175-2423-4156-99db-50be6a96aaee	88030	中桥加挂天网人脸1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.637554857657	30.45354648082114	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.937	2026-04-19 03:47:28.422	\N	\N	\N	\N	f	\N
97715fd7-ca12-4587-8696-2aad601e6e76	88031	中桥加挂天网人脸1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.637190070621	30.45347997319681	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.939	2026-04-19 03:47:28.424	\N	\N	\N	\N	f	\N
f5093aa1-42f9-426b-b5c4-edd2b2ed50f1	88032	中桥加挂天网人脸1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6375458111069	30.45310336007279	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.941	2026-04-19 03:47:28.426	\N	\N	\N	\N	f	\N
4c0e755a-1d6c-4631-9fe9-4a7e58bfe3e3	88122	中桥建材市场球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.637570996011	30.45524191963749	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.943	2026-04-19 03:47:28.428	\N	\N	\N	\N	f	\N
e0e9c9a2-612d-492a-acf1-85906c1fd79a	88194	广花路彭家乡路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.5997643558264	30.57485138775138	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.862	2026-04-19 03:47:28.33	\N	\N	\N	\N	f	\N
1f695775-d79d-458e-9527-04a0cd5af7a9	88005	蓝烧烤门口加挂天网人脸1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.627784050805	30.46204983158636	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.951	2026-04-19 03:47:28.438	\N	\N	\N	\N	f	\N
f6a68829-0702-41e2-9898-7ca6b7728802	88108	狮子桥加挂天网人脸1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6247562887789	30.4699078403934	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.953	2026-04-19 03:47:28.441	\N	\N	\N	\N	f	\N
b1ab5729-2ded-41e3-9406-86931c966f72	88109	狮子桥加挂天网人脸1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6248925065731	30.46974592680734	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.956	2026-04-19 03:47:28.443	\N	\N	\N	\N	f	\N
ebd1049f-455b-49d2-ab1a-4885f0a795a7	88126	球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6439103873478	30.45690644470674	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.958	2026-04-19 03:47:28.445	\N	\N	\N	\N	f	\N
d3819519-6965-42c8-b4a2-182d6e80cf29	88060	邓家盐皮蛋对面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6453909582739	30.52307332930806	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.96	2026-04-19 03:47:28.448	\N	\N	\N	\N	f	\N
64eb1b20-6347-4a81-8c38-eaf9e2a8b711	88047	协兴农贸市场中间	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6421647364023	30.52879625763793	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.962	2026-04-19 03:47:28.45	\N	\N	\N	\N	f	\N
8d38f74a-a8ef-4410-bf09-20ae66783662	88136	金狮社区门口 球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.639159107566	30.49855272122963	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.964	2026-04-19 03:47:28.452	\N	\N	\N	\N	f	\N
4de2364a-5ff3-4936-afbf-0087dd968127	88133	乐活城外停车场出入口一1球机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6365273828778	30.49801898793196	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.966	2026-04-19 03:47:28.454	\N	\N	\N	\N	f	\N
1ed39912-b930-4b1f-b953-390c510d19fb	88103	山水花园酒店路口人脸2个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6546064659909	30.44832381754064	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.968	2026-04-19 03:47:28.456	\N	\N	\N	\N	f	\N
38068125-3c5b-4071-b596-a3bf1f347bcc	88072	祖寺街街头 球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6247176182947	30.44352925449247	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.97	2026-04-19 03:47:28.459	\N	\N	\N	\N	f	\N
e2d5edb3-91bd-405a-9fb6-129ae8116c5b	88134	东方小学后门球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6348987616577	30.44537202028348	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.972	2026-04-19 03:47:28.461	\N	\N	\N	\N	f	\N
06f0e62e-6323-4203-a17d-ccce70730923	88088	朝阳大道人民医院东南门球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6487547812815	30.45184182226923	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.974	2026-04-19 03:47:28.463	\N	\N	\N	\N	f	\N
24dcc57c-06ea-4b9d-a517-50b94d152963	88079	吾悦广场3号门红绿灯路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6542413364114	30.44542449379448	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.976	2026-04-19 03:47:28.465	\N	\N	\N	\N	f	\N
d61394bf-e88e-4b8a-beaa-5da5d3eb4e45	88130	浅水半岛后面 断头路 抱立杆牌上面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6788267448316	30.43856551698886	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.978	2026-04-19 03:47:28.468	\N	\N	\N	\N	f	\N
9a379198-f2da-402f-a3f8-89120dd3393e	88198	小平大道与广花路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6231409380735	30.55663076640157	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.98	2026-04-19 03:47:28.47	\N	\N	\N	\N	f	\N
874932ca-391f-4242-b66a-50c37a9054e0	88193	小平大道与二环线路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6225069982665	30.55772159256369	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.982	2026-04-19 03:47:28.472	\N	\N	\N	\N	f	\N
1dd91df8-8d98-4460-98c3-9ee709f40332	88192	广花路与二环路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6226452153764	30.55770770710205	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.984	2026-04-19 03:47:28.475	\N	\N	\N	\N	f	\N
9e5f6c55-f673-4b7c-a4ab-084872f56f75	88170	广花路井河镇路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6702811226363	30.70376939622288	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.991	2026-04-19 03:47:28.481	\N	\N	\N	\N	f	\N
63bea791-7d01-4008-bb2f-76684d6c6552	88159	花石路龙台进场口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7858236833438	30.73268334766038	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.993	2026-04-19 03:47:28.484	\N	\N	\N	\N	f	\N
fe9eaee0-64ae-4639-a603-a52f610d3d8b	88177	花石路与马龙路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7761532643511	30.69649102959249	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.994	2026-04-19 03:47:28.486	\N	\N	\N	\N	f	\N
59f6b344-e06e-4603-93c8-ce61367a9562	88167	云龙进场口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7838310884969	30.76837172641313	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.996	2026-04-19 03:47:28.488	\N	\N	\N	\N	f	\N
0c9a36b4-ce0e-4bf2-a810-733d14969817	88174	恒升与东岳交界处1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7337041651363	30.66841781964934	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.998	2026-04-19 03:47:28.49	\N	\N	\N	\N	f	\N
42246a28-e936-40b4-a0e1-86f849d59c82	88010	小平大道与协兴大道路口2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6192969533012	30.53775425871527	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17	2026-04-19 03:47:28.493	\N	\N	\N	\N	f	\N
867c2c40-c1b1-4ace-9d7f-114a99d1445d	88164	花桥高速路十字路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6841893792472	30.79750361139165	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.002	2026-04-19 03:47:28.495	\N	\N	\N	\N	f	\N
238f551e-f9a6-4a90-b271-01cd0eed2f83	88152	石笋肖溪交界2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.8650191898614	30.67727843238997	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.004	2026-04-19 03:47:28.497	\N	\N	\N	\N	f	\N
17c8fec8-4f61-483b-b40d-5d5d3d121c6c	88182	广恒路石笋镇路口2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.7604281995262	30.61101181439743	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.007	2026-04-19 03:47:28.499	\N	\N	\N	\N	f	\N
c12e637d-cf0d-4343-a529-57b3af4ca6a3	88153	白市龙城三岔路口1个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.8572658621759	30.63704077513998	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.009	2026-04-19 03:47:28.502	\N	\N	\N	\N	f	\N
ce907034-149e-413a-854a-16b4e6c48424	88154	苟梭路白马大桥2个枪机	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.8325760780681	30.571607563546	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.011	2026-04-19 03:47:28.504	\N	\N	\N	\N	f	\N
e7d97b70-d5c3-49c0-b4cb-e414ffcef80c	88254	机场位球机1个(中桥派出所楼顶)	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6617652028456	30.43547244505628	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.013	2026-04-19 03:47:28.506	\N	\N	\N	\N	f	\N
6e994028-0305-431d-ade1-6b9322bbcdbd	88253	机场位球机1个(官胜派出所楼顶)	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6651729402193	30.42689677328915	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.015	2026-04-19 03:47:28.508	\N	\N	\N	\N	f	\N
a303ea83-0d08-419c-982e-a224b9d5945e	88011	小平故居西北门球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6379369571056	30.52339254112977	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.017	2026-04-19 03:47:28.51	\N	\N	\N	\N	f	\N
3efb148b-26aa-48ed-8e38-08ade1982791	88070	葫芦岛新增点位1	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6245864303951	30.47687452555107	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.019	2026-04-19 03:47:28.513	\N	\N	\N	\N	f	\N
692c386d-1a53-4532-b25b-b55900543bc1	88074	理工大学后门球机1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6775147366288	30.41926158094004	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.021	2026-04-19 03:47:28.515	\N	\N	\N	\N	f	\N
a868b00b-1a2e-4c6d-8b4f-47ac4a09fabe	88220	袁家坝路公交站	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.659352726276	30.44297695199694	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.023	2026-04-19 03:47:28.518	\N	\N	\N	\N	f	\N
b139c3e2-7022-4da9-82a0-8714872a1ee2	88221	第一个下穿隧道右	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6609373706408	30.43256943627608	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.025	2026-04-19 03:47:28.52	\N	\N	\N	\N	f	\N
638df92f-9a98-4d4b-9410-ba21914bc7c0	88222	第二个下穿隧道右	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6615027349038	30.4297548406805	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.027	2026-04-19 03:47:28.523	\N	\N	\N	\N	f	\N
cb0e8bd5-2ea0-4f7f-a8e4-b4e77bc28c5f	88223	公交站台3	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.665488332494	30.42396194335762	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.029	2026-04-19 03:47:28.525	\N	\N	\N	\N	f	\N
9440fe4d-17c6-4b67-a1fd-e377e49e2c1e	88033	中桥加挂天网人脸1个	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6379867817775	30.45340403251499	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:16.947	2026-04-19 03:47:28.433	\N	\N	\N	\N	f	\N
28e77fde-8bcf-43eb-b024-9e58a6444167	88231	理工大学对面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6763620005869	30.42608301720549	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.046	2026-04-19 03:47:28.543	\N	\N	\N	\N	f	\N
5b0344c4-7140-411c-bbfa-cf4d34e7b312	88232	奥体公交站	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6743783403919	30.42523404652235	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.048	2026-04-19 03:47:28.545	\N	\N	\N	\N	f	\N
795379ff-0bda-4d13-bd1c-7cc869560c91	88233	第二个下穿隧道左	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.66226481133	30.42970222626568	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.05	2026-04-19 03:47:28.547	\N	\N	\N	\N	f	\N
ebccae82-eb8e-4dc3-9c44-9b14742f69fa	88234	第一个下穿隧道右	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6616282694268	30.43287676747928	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.052	2026-04-19 03:47:28.549	\N	\N	\N	\N	f	\N
918978ad-8e6e-4257-a0eb-c3cb1866017c	83188	第三个下穿隧道	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6652507371594	30.42497872015444	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.054	2026-04-19 03:47:28.551	\N	\N	\N	\N	f	\N
cdd95da5-7c11-43f7-89c6-6371b30dc528	83039	官盛湖对面	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6807629531477	30.43440324990012	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.056	2026-04-19 03:47:28.554	\N	\N	\N	\N	f	\N
593fb926-ccc8-466d-acab-0bcad8f30673	83183	鹰达建材路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6620893689947	30.41408255894282	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.058	2026-04-19 03:47:28.556	\N	\N	\N	\N	f	\N
588df793-abf6-4b96-a08c-fc30bb63e073	83184	鹰达建材路口	天网赋能项目	bbd63f41-3d47-4f96-8e02-ffd4a628dd00	广安区	106.6618928486894	30.41434525270679	\N	ONLINE	\N	\N	\N	\N	\N	2026-04-19 03:46:17.06	2026-04-19 03:47:28.558	\N	\N	\N	\N	f	\N
c358a06e-3cc5-4bbb-87eb-67c91746482b	DX华美立家大门左202042	DX华美立家大门左202042	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601282	30.440266	51.150.202.42	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.003	\N	\N	\N	\N	f	\N
dc01f968-6dda-40b2-a8ea-c610ded4c912	DX华美立家大门左202042左2	DX华美立家大门左202042左2	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601282	30.440266	51.150.202.42	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.005	\N	\N	\N	\N	f	\N
e156b37c-71d4-46c6-8d1f-800a56919607	DX华美立家广场右侧200094	DX华美立家广场右侧200094	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.602908	30.440251	51.150.200.94	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.006	\N	\N	\N	\N	f	\N
9bb1b848-8ab3-4116-b443-dc8f15539018	DX华美立家广场外路口201085	DX华美立家广场外路口201085	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.60116	30.440664	51.150.201.85	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.007	\N	\N	\N	\N	f	\N
27e13c1c-1df0-459c-8bff-26102b9ce3c8	DX华美立家广场左侧200093	DX华美立家广场左侧200093	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601202	30.440696	51.150.200.93	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.009	\N	\N	\N	\N	f	\N
849c2f27-0d53-4c03-be08-a03a8e7d24d5	DX南出口三中右205028	DX南出口三中右205028	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606235	30.440467	51.150.205.28	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.01	\N	\N	\N	\N	f	\N
aa87506d-dc6d-4ca8-8e1b-693ba4d1bb4e	DX南出口三中右R205028	DX南出口三中右R205028	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606235	30.440467	51.150.205.28	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.012	\N	\N	\N	\N	f	\N
a1787a43-a3f5-4588-a944-b9e10429fdba	DX南出口入城方向205149	DX南出口入城方向205149	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605735	30.439926	51.150.205.149	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.013	\N	\N	\N	\N	f	\N
6fb372aa-5a69-4f48-83fc-5b1496091b6d	DX南出口出城方向205234	DX南出口出城方向205234	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604394	30.440016	51.150.205.234	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.014	\N	\N	\N	\N	f	\N
47f4aea6-ab91-4241-81f3-e7dfe1965172	DX南出口出城方向205235	DX南出口出城方向205235	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606125	30.439887	51.150.205.235	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.016	\N	\N	\N	\N	f	\N
b82bca6d-ca49-4b53-bd61-f400ca25ce83	DX南出口小城镇右205030	DX南出口小城镇右205030	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607066	30.439877	51.150.205.30	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.018	\N	\N	\N	\N	f	\N
76bda41e-ac47-42b7-abe3-5619754729db	DX南出口小城镇右R205030	DX南出口小城镇右R205030	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607066	30.439877	51.150.205.30	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.019	\N	\N	\N	\N	f	\N
1abe4859-becc-4c79-9403-1fd008302357	DX南出口小城镇左205029	DX南出口小城镇左205029	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607006	30.440027	51.150.205.29	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.02	\N	\N	\N	\N	f	\N
89caf7f1-78c3-466a-ae41-af1a1fc44201	DX华美立家大门右R202044	DX华美立家大门右R202044	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601282	30.440266	51.150.202.44	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.002	\N	\N	\N	\N	f	\N
0d203cb2-a267-4514-ab4b-f46c6973f393	DX南站停车场入口2GD202211	DX南站停车场入口2GD202211	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593603	30.451774	51.150.202.211	MAINTENANCE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-22 08:24:23.189	\N	\N	\N	\N	f	\N
744d4fda-ac81-418e-9bce-1f5b161ce1c6	DX南出口广三中右R205003	DX南出口广三中右R205003	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608207	30.442688	51.150.205.3	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.023	\N	\N	\N	\N	f	\N
a0744f67-6b24-4080-a33c-4204bf17d543	DX南出口泰和左205025	DX南出口泰和左205025	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604264	30.439966	51.150.205.25	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.025	\N	\N	\N	\N	f	\N
1dd800ba-5bb2-426c-96fa-09a218e44f67	DX南出口泰和左R205025	DX南出口泰和左R205025	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604264	30.439966	51.150.205.25	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.026	\N	\N	\N	\N	f	\N
501726c5-8f10-4c51-99c6-c8107f72633b	DX南出口泰和方向右202136	DX南出口泰和方向右202136	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604304	30.440196	51.150.202.136	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.028	\N	\N	\N	\N	f	\N
2870688a-9aea-4b31-b395-b7a08b4bbc86	DX南站与汽车站通道电梯口GD202216	DX南站与汽车站通道电梯口GD202216	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.595205	30.450523	51.150.202.216	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.029	\N	\N	\N	\N	f	\N
731a080e-3625-434e-8629-3e0531080c57	DX南站停车场入口3GD202212	DX南站停车场入口3GD202212	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593522	30.451706	51.150.202.212	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.032	\N	\N	\N	\N	f	\N
98fabc2a-32e7-4ccc-a1e1-1f2a0eb873f4	DX南站停车场入口4GD202213	DX南站停车场入口4GD202213	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59397	30.452084	51.150.202.213	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.034	\N	\N	\N	\N	f	\N
ef4519f4-8908-4a03-b8a9-bd7681bbf4fc	DX南站停车场通道202189	DX南站停车场通道202189	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59328	30.45219	51.150.202.189	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.035	\N	\N	\N	\N	f	\N
1417a035-9031-4a7b-a6af-ae9b69534b90	DX南站停车场通道202190	DX南站停车场通道202190	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5921	30.452981	51.150.202.190	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.036	\N	\N	\N	\N	f	\N
eb4000b7-71cc-4dd1-b415-ed158524b2b7	DX南站公交停车场出口1GD202210	DX南站公交停车场出口1GD202210	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593718	30.45183	51.150.202.210	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.038	\N	\N	\N	\N	f	\N
9684a884-7c70-480d-aefa-359de024056f	DX南站公交站通道202192	DX南站公交站通道202192	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59413	30.4519	51.150.202.192	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.039	\N	\N	\N	\N	f	\N
e5d6ee65-5f2d-4e83-8d9c-70bb48aff364	DX南站出口A206018	DX南站出口A206018	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59418	30.45158	51.150.206.18	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.04	\N	\N	\N	\N	f	\N
3968d8d6-20e7-4c19-a088-01a9b6a08baa	DX南站出口B206019	DX南站出口B206019	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594561	30.45128	51.150.206.19	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.042	\N	\N	\N	\N	f	\N
badd8bd3-0771-4bd2-bfbd-e2373acf3744	DX南站出口C206020	DX南站出口C206020	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59436	30.45107	51.150.206.20	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.043	\N	\N	\N	\N	f	\N
f25036b8-66c1-4aa5-bc9a-1eb9c0277b8c	DX南站出口D206021	DX南站出口D206021	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593941	30.45137	51.150.206.21	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.045	\N	\N	\N	\N	f	\N
656d91a5-2a13-49bb-9c05-270717789094	DX南站出口E206022	DX南站出口E206022	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59335	30.45236	51.150.206.22	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.046	\N	\N	\N	\N	f	\N
4ad346e4-c365-4b97-8599-2658e7e7205d	DX南站出口F206023	DX南站出口F206023	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59336	30.45237	51.150.206.23	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.048	\N	\N	\N	\N	f	\N
b826083a-aafd-448e-a5c2-78acf21e27e1	DX南站出口G206024	DX南站出口G206024	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59335	30.45238	51.150.206.24	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.052	\N	\N	\N	\N	f	\N
ff0e210c-8b61-4ba6-bd19-a33a3ab5b04d	DX南站出口H206025	DX南站出口H206025	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5929	30.452701	51.150.206.25	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.054	\N	\N	\N	\N	f	\N
3ca79fba-fc8d-4880-8f37-642ac7e507c3	DX南站出口I206026	DX南站出口I206026	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5929	30.452681	51.150.206.26	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.058	\N	\N	\N	\N	f	\N
f80e55f4-4218-47bd-994d-b8d127def8b5	DX南站出口J206027	DX南站出口J206027	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59431	30.45087	51.150.206.27	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.06	\N	\N	\N	\N	f	\N
070d634f-7744-4e73-9bd3-fbc1e4963064	DX南站出口K206028	DX南站出口K206028	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59291	30.452101	51.150.206.28	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.062	\N	\N	\N	\N	f	\N
ab42b988-d1fa-4460-a1a8-40bfbcefda9d	DX南站出口L206029	DX南站出口L206029	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59146	30.453091	51.150.206.29	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.064	\N	\N	\N	\N	f	\N
798b7667-9606-463f-9f0b-334ce15aae97	DX南站出口M206012	DX南站出口M206012	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59171	30.453411	51.150.206.12	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.066	\N	\N	\N	\N	f	\N
d1c17165-225a-4225-8f98-c09088ff13c2	DX南站出口N206013	DX南站出口N206013	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59189	30.453151	51.150.206.13	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.068	\N	\N	\N	\N	f	\N
2d494246-d9a5-4c3a-ba34-7c1fb3c3a5cf	DX南站出口P206014	DX南站出口P206014	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59211	30.453351	51.150.206.14	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.07	\N	\N	\N	\N	f	\N
3068c645-9574-411e-b1c7-5abaeec3b1dd	DX南站出口PR206014	DX南站出口PR206014	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59211	30.453351	51.150.206.14	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.071	\N	\N	\N	\N	f	\N
e68efb0a-63f1-490b-acdf-3327c072d14f	DX南站出口Q206015	DX南站出口Q206015	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5917	30.453421	51.150.206.15	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.072	\N	\N	\N	\N	f	\N
76108ffb-ef62-462c-b149-89836340a7f0	DX南出口广三中右205003	DX南出口广三中右205003	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608207	30.442688	51.150.205.3	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.022	\N	\N	\N	\N	f	\N
e800da5e-bbbe-4dd1-8a8d-c8b2f07ff041	DX南站通道楼梯206016	DX南站通道楼梯206016	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59243	30.452991	51.150.206.16	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.075	\N	\N	\N	\N	f	\N
5c689c01-06e1-4965-b089-a74f5df26588	DX南站通道楼梯206017	DX南站通道楼梯206017	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59387	30.45191	51.150.206.17	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.076	\N	\N	\N	\N	f	\N
9495d6d1-b7c0-4e53-a3c0-c4f43e96f562	DX南站通道楼梯R206016	DX南站通道楼梯R206016	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59243	30.452991	51.150.206.16	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.078	\N	\N	\N	\N	f	\N
7366e02f-8e88-4921-8b85-102a5dbc246d	DX南站通道楼梯R206017	DX南站通道楼梯R206017	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59387	30.45191	51.150.206.17	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.079	\N	\N	\N	\N	f	\N
81d7cfe7-9f0e-4244-af33-a96f9aa254fa	DX印象枣山202133	DX印象枣山202133	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600782	30.449568	51.150.202.133	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.081	\N	\N	\N	\N	f	\N
8fdca1e0-3cf7-4ec9-b865-6824f582a8d8	DX印象枣山202134	DX印象枣山202134	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600752	30.449548	51.150.202.134	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.082	\N	\N	\N	\N	f	\N
8e32641c-7912-4b76-a4bd-5271b6d2b839	DX印象枣山R202133	DX印象枣山R202133	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600782	30.449568	51.150.202.133	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.083	\N	\N	\N	\N	f	\N
50748d3a-2d20-4cc9-a4db-3cce6ab02641	DX友谊中学五福校区202009	DX友谊中学五福校区202009	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624138	30.447319	51.150.202.9	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.085	\N	\N	\N	\N	f	\N
7516ce46-92ae-4f99-a0aa-1f0693398500	DX友谊中学五福校区202010	DX友谊中学五福校区202010	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624128	30.447369	51.150.202.10	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.086	\N	\N	\N	\N	f	\N
1759913d-a7ef-42ab-a8a3-f3baa6509b4c	DX友谊中学五福校区202011	DX友谊中学五福校区202011	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624148	30.447329	51.150.202.11	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.088	\N	\N	\N	\N	f	\N
f3ab7c2e-f8f8-47f2-aa50-d79911a9e92d	DX友谊中学五福校区R202009	DX友谊中学五福校区R202009	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624138	30.447319	51.150.202.9	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.089	\N	\N	\N	\N	f	\N
74aa499f-4dd1-4597-bc84-855a5ba9fc04	DX和谐超市斜对面201091	DX和谐超市斜对面201091	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58841	30.446736	51.150.201.91	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.091	\N	\N	\N	\N	f	\N
6db38669-db8d-49d6-adb9-728347952ed9	DX售票厅通道202177	DX售票厅通道202177	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59628	30.450109	51.150.202.177	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.093	\N	\N	\N	\N	f	\N
2cd83dc8-9c95-4b5c-8470-44acc3137fec	DX四川省广安第三中学校201071	DX四川省广安第三中学校201071	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609963	30.445512	51.150.201.71	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.096	\N	\N	\N	\N	f	\N
bf09a34b-cc4c-4390-9981-0f97e2cfbf49	DX四期安置房后门230158	DX四期安置房后门230158	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.673518	30.471201	51.151.230.158	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.098	\N	\N	\N	\N	f	\N
b731e08c-b02a-4c48-9b7a-b1869a0a0fe5	DX四期安置房大门230156	DX四期安置房大门230156	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674551	30.471428	51.151.230.156	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.099	\N	\N	\N	\N	f	\N
883b4740-e1a9-4696-9deb-a43dd9dd18c9	DX四期安置房大门230157	DX四期安置房大门230157	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.67455	30.471428	51.151.230.157	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.101	\N	\N	\N	\N	f	\N
03a79932-a073-4c3b-be43-5bd911b3ceb3	DX四期安置房大门R230156	DX四期安置房大门R230156	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674551	30.471428	51.151.230.156	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.102	\N	\N	\N	\N	f	\N
5e2a58fe-6433-42c2-9a2c-94e852d002f0	DX四期安置房大门R230157	DX四期安置房大门R230157	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674551	30.471428	51.151.230.157	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.104	\N	\N	\N	\N	f	\N
c2e24e22-ee43-411e-b30f-d62e84ec0a65	DX四期安置房师大附九230159	DX四期安置房师大附九230159	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.672968	30.471348	51.151.230.159	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.105	\N	\N	\N	\N	f	\N
3f175f26-8a43-42da-aa7e-5527311e88eb	DX四期安置房师大附九230160	DX四期安置房师大附九230160	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.672968	30.471348	51.151.230.160	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.107	\N	\N	\N	\N	f	\N
256ec7d9-b79a-48ca-973e-7a1ad92bd3ac	DX四期安置房师大附九230161	DX四期安置房师大附九230161	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.672968	30.471348	51.151.230.161	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.108	\N	\N	\N	\N	f	\N
98677172-992f-43d0-81ab-c720ee8e5692	DX园区政府大门202124	DX园区政府大门202124	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601492	30.445667	51.150.202.124	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.109	\N	\N	\N	\N	f	\N
69038fdf-84a7-42f0-be55-8cef899e8226	DX国际财富中心205103	DX国际财富中心205103	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.588939	30.444441	51.150.205.103	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.111	\N	\N	\N	\N	f	\N
38dc8ded-3195-4e41-86e7-eee8909d820e	DX大桥社区230169	DX大桥社区230169	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.874458	30.492924	51.151.230.169	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.112	\N	\N	\N	\N	f	\N
e8ad3fa0-6b4a-4993-87aa-23eafde9222c	DX天城生活广场斜对面201094	DX天城生活广场斜对面201094	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.587237	30.448599	51.150.201.94	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.114	\N	\N	\N	\N	f	\N
550aada7-8b7d-4e42-90f3-fa7d6367dab3	DX天城街广晟医药斜对面201093	DX天城街广晟医药斜对面201093	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.584523	30.450768	51.150.201.93	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.115	\N	\N	\N	\N	f	\N
83a65f11-ca0a-45cf-9035-e4097150ed7e	DX天福陵园202026	DX天福陵园202026	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.620381	30.435773	51.150.202.26	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.117	\N	\N	\N	\N	f	\N
8ff01894-dea5-412a-ae73-b806ef39ce31	YC2025-0400	石垭镇石垭至罗渡方向	2025天网新建	cat-yuechi-2025	岳池县	106.503098	30.465366	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.941	2026-04-21 06:42:42.941	\N	\N	\N	\N	f	\N
a6a61e61-52d5-4f8b-a51e-3ec2524c2b76	DX南站警务室206030	DX南站警务室206030	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.591731	30.452261	51.150.206.30	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.074	\N	\N	\N	\N	f	\N
32bd9365-d5cf-49a0-8de2-af927130141a	YC2025-0401	石垭镇石普大街号	2025天网新建	cat-yuechi-2025	岳池县	106.493136	30.466625	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.943	2026-04-21 06:42:42.943	\N	\N	\N	\N	f	\N
001fc504-1570-423c-aee0-936952559cea	DX天网小城镇窑湾街路口200067	DX天网小城镇窑湾街路口200067	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.623957	30.441848	51.150.200.67	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.12	\N	\N	\N	\N	f	\N
85e47640-4618-466b-9a81-151a83c1ab87	DX天网川渝家居建材城斜对面201097	DX天网川渝家居建材城斜对面201097	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.584828	30.446457	51.150.201.97	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.121	\N	\N	\N	\N	f	\N
9562fa3d-ff61-4959-ac56-8386d4fa8951	DX天网广南东路广高新城外200076	DX天网广南东路广高新城外200076	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612046	30.448485	51.150.200.76	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.123	\N	\N	\N	\N	f	\N
945a9adb-2699-404d-9348-055accfcc374	DX天网广武路中国石油旁201099	DX天网广武路中国石油旁201099	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609631	30.439812	51.150.201.99	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.124	\N	\N	\N	\N	f	\N
41d90b88-89c5-4560-925e-4a926f095078	DX天网广武路国强二手强门口201100	DX天网广武路国强二手强门口201100	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61164	30.439948	51.150.201.100	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.125	\N	\N	\N	\N	f	\N
3544cfe5-603a-42d8-9dcd-2eb40bd83768	DX天网广福社区卫生中心右侧巷道200064	DX天网广福社区卫生中心右侧巷道200064	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624869	30.445919	51.150.200.64	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.127	\N	\N	\N	\N	f	\N
e25a85bd-c218-4b56-81d0-4381dc9659fa	DX天网广福社区卫生中心左侧巷道200065	DX天网广福社区卫生中心左侧巷道200065	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624659	30.445079	51.150.200.65	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.128	\N	\N	\N	\N	f	\N
7b6da999-20cf-47d0-998a-eab3c83dba01	DX天网建民中路201088	DX天网建民中路201088	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.588305	30.450462	51.150.201.88	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.129	\N	\N	\N	\N	f	\N
d2a9a502-fe57-4b93-a1a4-b744257d0f5d	DX天网枣山镇三岔路口200072	DX天网枣山镇三岔路口200072	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606396	30.45052	51.150.200.72	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.131	\N	\N	\N	\N	f	\N
839b8235-ff6e-44ae-be42-78a6a6517880	DX天网枣山镇农贸市场内侧过道200075	DX天网枣山镇农贸市场内侧过道200075	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606206	30.447808	51.150.200.75	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.132	\N	\N	\N	\N	f	\N
748e9f94-9aec-4465-8fcb-02b2e52e56f5	DX天网枣山镇洗车店弯道处200071	DX天网枣山镇洗车店弯道处200071	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605886	30.450629	51.150.200.71	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.134	\N	\N	\N	\N	f	\N
5a2833e9-c56f-4f43-a8a2-d44ae1206a34	DX天网物流园区铁路桥涵洞处200070	DX天网物流园区铁路桥涵洞处200070	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58626	30.452445	51.150.200.70	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.135	\N	\N	\N	\N	f	\N
94362f08-7eef-4d22-a60c-9e492e7920a8	DX天网长乐社区大门左侧绿化带内200069	DX天网长乐社区大门左侧绿化带内200069	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.622096	30.439148	51.150.200.69	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.137	\N	\N	\N	\N	f	\N
1d572c94-d061-4211-b0b3-9dc15d876d59	DX天网马石梯街186号200060	DX天网马石梯街186号200060	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.62531	30.44835	51.150.200.60	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.138	\N	\N	\N	\N	f	\N
599595d7-ad7a-49e7-a8f7-5235e65bf6a6	DX天网马石梯街全民水库管理200061	DX天网马石梯街全民水库管理200061	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.623918	30.448489	51.150.200.61	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.139	\N	\N	\N	\N	f	\N
284de500-4bd5-4862-817e-b66e9fe9f4f4	DX天网马石梯街超臣电器公司对面200062	DX天网马石梯街超臣电器公司对面200062	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.622475	30.448717	51.150.200.62	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.141	\N	\N	\N	\N	f	\N
e4ac3771-c891-4ef0-b2ac-a1e4aa007d91	DX奎阁公馆230150	DX奎阁公馆230150	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.666516	30.47277	51.151.230.150	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.142	\N	\N	\N	\N	f	\N
2a170f8a-6c6c-4891-af33-b1be0b76bf79	DX奎阁医院幼儿园大门外229064	DX奎阁医院幼儿园大门外229064	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.676991	30.488275	51.151.229.64	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.143	\N	\N	\N	\N	f	\N
a4d534ef-14e6-4c39-ac0d-a167c1671d09	DX奎阁医院幼儿园大门外229065	DX奎阁医院幼儿园大门外229065	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.676991	30.488275	51.151.229.65	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.145	\N	\N	\N	\N	f	\N
77578c74-e6b1-4387-aadb-16a351ca29e4	DX奎阁名城230151	DX奎阁名城230151	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668171	30.472173	51.151.230.151	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.146	\N	\N	\N	\N	f	\N
891b2dd0-3b5b-48dc-9b80-adc7855f8c98	DX奎阁大桥右侧230075	DX奎阁大桥右侧230075	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664739	30.486675	51.151.230.75	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.147	\N	\N	\N	\N	f	\N
08ef1224-b9d7-40d4-8b72-787593ee9592	DX奎阁大桥右侧230076	DX奎阁大桥右侧230076	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664739	30.486675	51.151.230.76	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.149	\N	\N	\N	\N	f	\N
6b391892-f6bf-4710-8a4c-e4659ddbd587	DX奎阁大桥左侧230071	DX奎阁大桥左侧230071	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664739	30.486675	51.151.230.71	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.15	\N	\N	\N	\N	f	\N
c06cb240-647d-4ab7-9018-774701f6fa72	DX奎阁大桥左侧230072	DX奎阁大桥左侧230072	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664739	30.486675	51.151.230.72	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.151	\N	\N	\N	\N	f	\N
66a7c86a-d263-42e5-9bc5-32504f1f8864	DX奎阁大桥左侧230073	DX奎阁大桥左侧230073	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664739	30.486675	51.151.230.73	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.153	\N	\N	\N	\N	f	\N
87143794-f32b-4a1e-b648-404461434143	DX奎阁大道一中原路230139	DX奎阁大道一中原路230139	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.669742	30.471375	51.151.230.139	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.154	\N	\N	\N	\N	f	\N
b9dd8462-75ca-4e85-8801-81294987c504	DX奎阁大道一中原路230140	DX奎阁大道一中原路230140	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.669742	30.471375	51.151.230.140	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.156	\N	\N	\N	\N	f	\N
67ba35fc-b05e-4e86-a2fc-6a57ddafff21	DX天网小城镇挖龙山路口200068	DX天网小城镇挖龙山路口200068	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.623186	30.440126	51.150.200.68	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:39.118	\N	\N	\N	\N	f	\N
5a90789f-b171-4583-9580-82359bdf15f6	DX奎阁大道延伸段丁字路229057	DX奎阁大道延伸段丁字路229057	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.680734	30.465067	51.151.229.57	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.158	\N	\N	\N	\N	f	\N
18b19fd3-5ec1-4cd9-ae89-d177a85bbfdd	DX奎阁大道延伸深广大道229059	DX奎阁大道延伸深广大道229059	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.687296	30.459272	51.151.229.59	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.16	\N	\N	\N	\N	f	\N
34d26816-ef9e-4c2c-bd06-ede2499db342	DX奎阁大道派出所230130	DX奎阁大道派出所230130	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.67325	30.468612	51.151.230.130	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.161	\N	\N	\N	\N	f	\N
9336682c-83fb-4541-a05e-d81d30690c8c	DX奎阁大道派出所230131	DX奎阁大道派出所230131	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.67325	30.468613	51.151.230.131	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.163	\N	\N	\N	\N	f	\N
c8ff6adb-45c4-4b0e-96cc-af609f3c2295	DX奎阁派出所230143	DX奎阁派出所230143	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.673133	30.469016	51.151.230.143	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.164	\N	\N	\N	\N	f	\N
98ac18b2-a87d-4bdf-8117-2e7a4fa9a951	DX奎阁派出所230144	DX奎阁派出所230144	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.673133	30.469016	51.151.230.144	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.165	\N	\N	\N	\N	f	\N
b429abd9-b0e0-47de-8e51-1a203ec8028f	DX奎阁社区医院230149	DX奎阁社区医院230149	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.667688	30.472681	51.151.230.149	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.167	\N	\N	\N	\N	f	\N
5582c23c-d341-4966-8f2e-a2e68eb18fdc	DX奎阁社区医院R230149	DX奎阁社区医院R230149	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.667688	30.472681	51.151.230.149	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.168	\N	\N	\N	\N	f	\N
b6b8c4b1-6a44-48aa-b364-b0a56b5d9cd6	DX奎阁街道办230137	DX奎阁街道办230137	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668279	30.472349	51.151.230.137	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.17	\N	\N	\N	\N	f	\N
3f8a10da-768a-45f7-95ca-4e094225ce27	DX奎阁街道办R230137	DX奎阁街道办R230137	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668279	30.472349	51.151.230.137	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.171	\N	\N	\N	\N	f	\N
aded6ff7-c799-4342-a977-0865e875cf29	DX奎阁街道办事处230136	DX奎阁街道办事处230136	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668279	30.472349	51.151.230.136	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.173	\N	\N	\N	\N	f	\N
465974c5-7d19-4228-b24f-32e7f244f3d3	DX奎阁街道办大门外230138	DX奎阁街道办大门外230138	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668012	30.472503	51.151.230.138	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.174	\N	\N	\N	\N	f	\N
39bab6fd-1430-4232-a07e-db0e621c6a89	DX奎阁街道办大门外230138R	DX奎阁街道办大门外230138R	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668012	30.472503	51.151.230.138	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.175	\N	\N	\N	\N	f	\N
eb250727-6dd8-4673-8cd6-41e195c65bf5	DX奎阁锦苑230147	DX奎阁锦苑230147	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.672589	30.469682	51.151.230.147	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.177	\N	\N	\N	\N	f	\N
9f4c65e3-9b3b-4485-abd1-b798202aad5f	DX奎阁锦苑230148	DX奎阁锦苑230148	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.672589	30.469682	51.151.230.148	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.178	\N	\N	\N	\N	f	\N
829477e6-97d7-4f9f-8124-aad6d23fbe77	DX奎阁锦苑230148R	DX奎阁锦苑230148R	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.672589	30.469682	51.151.230.148	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.18	\N	\N	\N	\N	f	\N
f5b6f443-49dd-4320-8a99-83871c679c44	DX安市纪委-广武右205045	DX安市纪委-广武右205045	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58585	30.441862	51.150.205.45	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.181	\N	\N	\N	\N	f	\N
204dd103-2b22-4b27-80e4-6ab35c38c982	DX安市纪委-广武右R205045	DX安市纪委-广武右R205045	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58585	30.441862	51.150.205.45	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.182	\N	\N	\N	\N	f	\N
6b23168d-55d5-4d48-8dba-ae5a9c659222	DX安市纪委-广武左205044	DX安市纪委-广武左205044	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58603	30.441942	51.150.205.44	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.184	\N	\N	\N	\N	f	\N
2a2b50a5-80ad-4ea9-971e-35ac29306901	DX安市纪委-广武左R205044	DX安市纪委-广武左R205044	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58603	30.441942	51.150.205.44	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.185	\N	\N	\N	\N	f	\N
7c8b9247-cc87-4e9a-91b8-7afcc3e61504	DX安民路互联网小镇230097	DX安民路互联网小镇230097	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.666536	30.471689	51.151.230.97	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.187	\N	\N	\N	\N	f	\N
a40d82e4-5c34-41b1-b509-0201ab9baf72	DX安民路互联网小镇230098	DX安民路互联网小镇230098	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.666536	30.471689	51.151.230.98	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.188	\N	\N	\N	\N	f	\N
63414507-1666-4e61-8ffa-5da517614a0b	DX安汉新能源230014	DX安汉新能源230014	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.859224	30.501388	51.151.230.14	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.19	\N	\N	\N	\N	f	\N
50de335d-b114-4721-abf0-328558bd33f3	DX小城镇加油站204112	DX小城镇加油站204112	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624398	30.443668	51.150.204.112	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.191	\N	\N	\N	\N	f	\N
3bc0ed6f-e205-4ebf-8ff6-dd564e0f7bd6	DX小城镇加油站204113	DX小城镇加油站204113	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624408	30.443698	51.150.204.113	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.193	\N	\N	\N	\N	f	\N
e511fb84-7904-48b8-bcf2-74d6b2a80bf5	DX小平大道火山村居委会旁207140	DX小平大道火山村居委会旁207140	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604117	30.468382	51.150.207.140	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.194	\N	\N	\N	\N	f	\N
abd15cb1-bedf-40a5-b0f2-15a864ba9f08	DX小平大道火山村居委会旁R207140	DX小平大道火山村居委会旁R207140	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604117	30.468383	51.150.207.140	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.195	\N	\N	\N	\N	f	\N
83719e85-80d4-4a36-be61-c80aa29e4f8b	DX小平大道重向学校公交站旁207139	DX小平大道重向学校公交站旁207139	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599403	30.460631	51.150.207.139	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.197	\N	\N	\N	\N	f	\N
c4197faf-fd7d-432f-b761-42d03ad9de98	DX奎阁大道一云谷路230112	DX奎阁大道一云谷路230112	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.682329	30.464093	51.151.230.112	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.157	\N	\N	\N	\N	f	\N
8e1b3d34-0323-45e5-91d5-fc3053b4fb83	DX岩山安置房202122	DX岩山安置房202122	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603253	30.443867	51.150.202.122	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.2	\N	\N	\N	\N	f	\N
be0fce6e-0aaa-44e7-a2e7-24651ca456fd	DX岩陡湾街小城印象车库口207130	DX岩陡湾街小城印象车库口207130	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.62192	30.440087	51.150.207.130	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.201	\N	\N	\N	\N	f	\N
81f68b21-ac2a-4183-a2d3-2e9070761e63	DX巴广渝高速路出入口对面201066	DX巴广渝高速路出入口对面201066	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.581829	30.437276	51.150.201.66	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.202	\N	\N	\N	\N	f	\N
79205155-bdf8-4395-913e-2c7f50ddff69	DX市妇幼保健院北门右路口207166	DX市妇幼保健院北门右路口207166	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.648263	30.430489	51.150.207.166	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.204	\N	\N	\N	\N	f	\N
0f536d6f-be60-4216-9f9b-638337f74837	DX市妇幼保健院北门右路口R207166	DX市妇幼保健院北门右路口R207166	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.648263	30.430489	51.150.207.166	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.205	\N	\N	\N	\N	f	\N
c49452d6-5165-4e30-9107-006b10d72851	DX市妇幼保健院北门右路口二207165	DX市妇幼保健院北门右路口二207165	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.648263	30.430489	51.150.207.165	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.207	\N	\N	\N	\N	f	\N
78224bc6-95ae-4318-8111-b1155b20ccd4	DX市妇幼保健院北门右路口二R207165	DX市妇幼保健院北门右路口二R207165	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.648263	30.430489	51.150.207.165	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.208	\N	\N	\N	\N	f	\N
4db804cf-94ce-4f18-838b-df3d0797d606	DX市妇幼保健院北门左路口一207173	DX市妇幼保健院北门左路口一207173	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.643997	30.43058	51.150.207.173	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.209	\N	\N	\N	\N	f	\N
3179f6f4-b92a-4b8c-8411-29b98e1f5454	DX市妇幼保健院北门左路口一R207173	DX市妇幼保健院北门左路口一R207173	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.643997	30.43058	51.150.207.173	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.211	\N	\N	\N	\N	f	\N
4c770200-272e-4f6d-8886-4681ab124135	DX市妇幼保健院北门左路口二207142	DX市妇幼保健院北门左路口二207142	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.644011	30.43056	51.150.207.142	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.213	\N	\N	\N	\N	f	\N
02752f05-827f-4de4-9357-86437c077834	DX市妇幼保健院北门左路口二R207142	DX市妇幼保健院北门左路口二R207142	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.644011	30.43056	51.150.207.142	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.214	\N	\N	\N	\N	f	\N
855e2d4b-dcdb-40ab-975d-dec37d6cb5e5	DX市纪委-侏罗纪右205043	DX市纪委-侏罗纪右205043	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58621	30.442652	51.150.205.43	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.216	\N	\N	\N	\N	f	\N
14b85868-cfb9-40a5-a3c7-13c6152b1d66	DX市纪委-侏罗纪右R205043	DX市纪委-侏罗纪右R205043	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58621	30.442652	51.150.205.43	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.217	\N	\N	\N	\N	f	\N
3999cad7-42ec-4d3e-8b2e-eba6f4062d36	DX市纪委临港右205048	DX市纪委临港右205048	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5853	30.443043	51.150.205.48	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.218	\N	\N	\N	\N	f	\N
5d1afcad-f9c1-4a73-bb82-dfaf0b37865a	DX市纪委临港右R205048	DX市纪委临港右R205048	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5853	30.443043	51.150.205.48	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.22	\N	\N	\N	\N	f	\N
40753dec-7e79-444b-9e97-1b2e0e9ef5c3	DX市纪委大门右205049	DX市纪委大门右205049	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5854	30.442572	51.150.205.49	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.221	\N	\N	\N	\N	f	\N
05b3d52e-51a5-4261-9e9d-9821c0682275	DX市纪委大门右205050	DX市纪委大门右205050	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58539	30.442582	51.150.205.50	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.222	\N	\N	\N	\N	f	\N
2cb204bc-0a40-4380-b56f-17f2110f26ba	DX市纪委大门右205051	DX市纪委大门右205051	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58542	30.442562	51.150.205.51	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.224	\N	\N	\N	\N	f	\N
a5054b28-37ad-485b-b080-8025456f0771	DX市纪委大门右L205087	DX市纪委大门右L205087	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58495	30.443533	51.150.205.87	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.225	\N	\N	\N	\N	f	\N
3e7232b5-e02b-448f-9ac8-c4b5b55c32ca	DX市纪委大门右R205049	DX市纪委大门右R205049	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5854	30.442572	51.150.205.49	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.227	\N	\N	\N	\N	f	\N
5bd245f6-1b61-4698-8b5d-e29046137b5c	DX市纪委大门右R205050	DX市纪委大门右R205050	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58539	30.442582	51.150.205.50	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.228	\N	\N	\N	\N	f	\N
f9ad6bca-e363-4c5e-b267-5d456ac6f22f	DX市纪委大门右R205051	DX市纪委大门右R205051	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58542	30.442562	51.150.205.51	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.229	\N	\N	\N	\N	f	\N
8b95a477-dcc0-4a7c-b74e-3609c42839ac	DX市纪委大门右R205087	DX市纪委大门右R205087	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58495	30.443533	51.150.205.87	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.231	\N	\N	\N	\N	f	\N
35bcf34f-8a9f-40f4-a19f-aa6982883b83	DX市纪委大门左205046	DX市纪委大门左205046	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58517	30.443003	51.150.205.46	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.232	\N	\N	\N	\N	f	\N
0e3f4628-590a-4ad1-891e-99068790b053	DX市纪委大门左205047	DX市纪委大门左205047	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58516	30.442983	51.150.205.47	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.233	\N	\N	\N	\N	f	\N
4c2ea949-204e-43d1-a4bb-dceef044fa8d	DX市纪委大门左L205085	DX市纪委大门左L205085	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58507	30.443263	51.150.205.85	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.235	\N	\N	\N	\N	f	\N
88c7ca46-a566-4591-ace3-8f0be216e1b1	DX市纪委大门左R205046	DX市纪委大门左R205046	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58517	30.443003	51.150.205.46	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.236	\N	\N	\N	\N	f	\N
d2af4db3-9c83-4781-a9ef-1b9f9ee77d5d	DX岩山安置房202121	DX岩山安置房202121	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603283	30.443967	51.150.202.121	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.198	\N	\N	\N	\N	f	\N
f055275c-17ec-4a61-9e38-f0600b70622b	DX帝谷三期转盘L207177	DX帝谷三期转盘L207177	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592207	30.437597	51.150.207.177	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.239	\N	\N	\N	\N	f	\N
13c2e381-ad27-41dc-9f4a-c397df3fa67f	DX帝谷三期转盘R207177	DX帝谷三期转盘R207177	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592207	30.437597	51.150.207.177	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.24	\N	\N	\N	\N	f	\N
9b6c612a-0a2a-4f72-9ec5-5b10b2878909	DX广三中公交站202111	DX广三中公交站202111	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.611531	30.44713	51.150.202.111	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.242	\N	\N	\N	\N	f	\N
f41a2772-406e-4721-8d24-9ba9b94faefc	DX广三中公交站202112	DX广三中公交站202112	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.611541	30.44711	51.150.202.112	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.243	\N	\N	\N	\N	f	\N
33df515b-1310-428d-a255-81284ec8127b	DX广华大道入城方向205223	DX广华大道入城方向205223	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597109	30.426633	51.150.205.223	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.244	\N	\N	\N	\N	f	\N
d01118e9-3738-4552-a605-efcd1e4f3df0	DX广华大道出城方向205222	DX广华大道出城方向205222	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597359	30.426383	51.150.205.222	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.246	\N	\N	\N	\N	f	\N
2af02b9d-1a1f-403d-a5da-04d1615bc969	DX广华大道埝清村桥下203013	DX广华大道埝清村桥下203013	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.521911	30.477867	51.150.203.13	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.247	\N	\N	\N	\N	f	\N
53bbb5d8-43f1-4eec-8466-ce9ef3a7f516	DX广华大道埝清村桥下207104	DX广华大道埝清村桥下207104	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.636295	30.422239	51.150.207.104	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.249	\N	\N	\N	\N	f	\N
663ebbf5-9392-4f85-8690-006d6f1e6f6b	DX广华大道孵化园旁201055	DX广华大道孵化园旁201055	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596921	30.426596	51.150.201.55	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.25	\N	\N	\N	\N	f	\N
551c7422-48fb-4ac4-a4c7-ba209a23769c	DX广华大道帝谷公园对面201058	DX广华大道帝谷公园对面201058	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.589165	30.436801	51.150.201.58	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.251	\N	\N	\N	\N	f	\N
86302bd4-e896-40d3-b0d9-bb416852df98	DX广华大道帝谷路口对面二203020	DX广华大道帝谷路口对面二203020	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.589174	30.436679	51.150.203.20	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.253	\N	\N	\N	\N	f	\N
465e1ebe-9996-450e-93af-37daf5bf0ce6	DX广华大道插旗村入口桥旁207126	DX广华大道插旗村入口桥旁207126	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.595253	30.425229	51.150.207.126	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.254	\N	\N	\N	\N	f	\N
40f50d78-51ba-4ece-934c-6c5daa7e1337	DX广华大道插旗村入口桥旁二207127	DX广华大道插旗村入口桥旁二207127	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.595253	30.425229	51.150.207.127	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.255	\N	\N	\N	\N	f	\N
0a39ab49-d63d-44e9-a058-d10036c68f97	DX广华大道红涛汽修207164	DX广华大道红涛汽修207164	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609175	30.419335	51.150.207.164	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.257	\N	\N	\N	\N	f	\N
b93e6aae-5533-4e5a-97e4-172c854675e0	DX广华大道红涛汽修二207163	DX广华大道红涛汽修二207163	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609175	30.419335	51.150.207.163	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.258	\N	\N	\N	\N	f	\N
a74e45ca-9179-4059-b593-c559720da3b7	DX广华大道酢坊村路口201056	DX广华大道酢坊村路口201056	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.618087	30.418357	51.150.201.56	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.259	\N	\N	\N	\N	f	\N
2183c1e9-7681-4fd8-8f8e-46769f669ee5	DX广南东路201045	DX广南东路201045	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601664	30.452839	51.150.201.45	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.261	\N	\N	\N	\N	f	\N
994d729a-4a00-4b7a-a6ba-8f6982952d1b	DX广南东路四岔路口203014	DX广南东路四岔路口203014	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.528113	30.479446	51.150.203.14	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.262	\N	\N	\N	\N	f	\N
7d0f250c-f95a-4e44-8dea-820757732556	DX广南西路201046	DX广南西路201046	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.595292	30.456573	51.150.201.46	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.264	\N	\N	\N	\N	f	\N
40e01997-f78a-4c4b-b9d6-df8acebf89df	DX广南西路光正教育201047	DX广南西路光正教育201047	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592164	30.458719	51.150.201.47	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.265	\N	\N	\N	\N	f	\N
71e2aa94-92c9-4f7d-8bc2-8195fa892c01	DX广安三中新街200097	DX广安三中新街200097	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61045	30.44898	51.150.200.97	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.266	\N	\N	\N	\N	f	\N
ca9ae902-d39c-48d1-a3fa-c6728cf6b752	DX广安光正实验学校205129	DX广安光正实验学校205129	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59396	30.457171	51.150.205.129	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.268	\N	\N	\N	\N	f	\N
a4af3a3a-3881-4ab7-9c94-96bd503da311	DX广安光正实验学校大门左侧205250	DX广安光正实验学校大门左侧205250	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59421	30.457191	51.150.205.250	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.269	\N	\N	\N	\N	f	\N
eef33caf-119f-4a5c-a4cd-d78c6a5ee3e2	DX广安区鞍山小学校201064	DX广安区鞍山小学校201064	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58161	30.418511	51.150.201.64	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.271	\N	\N	\N	\N	f	\N
1e4507d9-87dd-4d7e-b33e-58ead577c707	DX广安南站人员出入通道202187	DX广安南站人员出入通道202187	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59366	30.45186	51.150.202.187	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.272	\N	\N	\N	\N	f	\N
7f242e0b-b7be-4c80-86d8-13a37198df52	DX广安南站入口右205026	DX广安南站入口右205026	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606065	30.440547	51.150.205.26	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.273	\N	\N	\N	\N	f	\N
c892ffe2-46ff-493a-a050-6a6d55efbb1c	DX广安南站入口右R205026	DX广安南站入口右R205026	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606065	30.440547	51.150.205.26	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.275	\N	\N	\N	\N	f	\N
0bb22d8e-f6c5-44fb-8fb2-f382474ccf39	DX帝谷三期转盘207177	DX帝谷三期转盘207177	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592207	30.437597	51.150.207.177	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:39.237	\N	\N	\N	\N	f	\N
5e4cc82a-423e-478a-8d1f-d2d5fc27aa7a	DX广安工业学校对面L205065	DX广安工业学校对面L205065	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603003	30.448028	51.150.205.65	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.277	\N	\N	\N	\N	f	\N
82a09d23-ac78-4284-ba65-d4b4ec4a7788	DX广安工业学校对面R205066	DX广安工业学校对面R205066	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.602993	30.448008	51.150.205.66	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.279	\N	\N	\N	\N	f	\N
143e9b61-7a55-4e2f-b4e5-f9608645106c	DX广安市广安区五福学校斜对面200063	DX广安市广安区五福学校斜对面200063	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624168	30.447619	51.150.200.63	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.28	\N	\N	\N	\N	f	\N
5e3d358d-b1bd-4492-a80a-552b8401f63c	DX广安市广安区阳光贝贝幼儿园204106	DX广安市广安区阳光贝贝幼儿园204106	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624829	30.448319	51.150.204.106	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.282	\N	\N	\N	\N	f	\N
25d9e59d-3bbf-4d9d-9ad6-a6b17a54dc72	DX广安市广安区阳光贝贝幼儿园右侧204105	DX广安市广安区阳光贝贝幼儿园右侧204105	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624819	30.448329	51.150.204.105	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.283	\N	\N	\N	\N	f	\N
5ac3cf3b-49b3-438f-8eb2-0bde1a832cf4	DX广安港指挥部229044	DX广安港指挥部229044	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.696671	30.458195	51.151.229.44	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.284	\N	\N	\N	\N	f	\N
f7c6142a-2eef-4dd4-812a-e96f4e961ef7	DX广安港指挥部全景229044	DX广安港指挥部全景229044	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.696671	30.458195	51.151.229.44	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.286	\N	\N	\N	\N	f	\N
de77c208-ac18-4e94-bd99-3d54d7e06f7a	DX广岳大道与堰塘湾街岔路口201098	DX广岳大道与堰塘湾街岔路口201098	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.580839	30.447439	51.150.201.98	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.287	\N	\N	\N	\N	f	\N
719caff3-82cd-4224-b78d-d69799ca09ef	DX广岳大道与广门岔路口200103	DX广岳大道与广门岔路口200103	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.572779	30.464671	51.150.200.103	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.288	\N	\N	\N	\N	f	\N
cde3584c-4fe5-422b-8598-383f6099453d	DX广岳大道伟人源家具厂旁203022	DX广岳大道伟人源家具厂旁203022	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.566976	30.470444	51.150.203.22	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.29	\N	\N	\N	\N	f	\N
c26ce238-1177-4947-839f-c16cf1567501	DX广岳大道侏罗纪公园旁201096	DX广岳大道侏罗纪公园旁201096	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58475	30.444088	51.150.201.96	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.291	\N	\N	\N	\N	f	\N
a1410758-cdfa-448c-840a-0602968e5448	DX广岳大道入城方向205227	DX广岳大道入城方向205227	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.572	30.465862	51.150.205.227	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.293	\N	\N	\N	\N	f	\N
9ed6cf61-cd87-40ff-b244-69405f994599	DX广岳大道出城方向205226	DX广岳大道出城方向205226	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.57145	30.466262	51.150.205.226	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.294	\N	\N	\N	\N	f	\N
0ce5e9b1-868a-4716-a15d-718d43745825	DX广岳大道岳门村桥下右203024	DX广岳大道岳门村桥下右203024	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.539233	30.48946	51.150.203.24	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.295	\N	\N	\N	\N	f	\N
db674fe0-1e7a-4620-9072-785a5d3b99c1	DX广岳大道岳门村桥下左201080	DX广岳大道岳门村桥下左201080	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.56055	30.473622	51.150.201.80	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.297	\N	\N	\N	\N	f	\N
32d2c1ae-a41c-4083-93a7-f2abe1d10565	DX广岳大道银峰村路口201052	DX广岳大道银峰村路口201052	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.573226	30.45629	51.150.201.52	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.298	\N	\N	\N	\N	f	\N
b2f25bf3-f086-4b4b-8faf-f5652ee3e5de	DX广武东路-李家院L205101	DX广武东路-李家院L205101	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.590249	30.440819	51.150.205.101	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.299	\N	\N	\N	\N	f	\N
a9adfd82-44ac-4888-8d8b-260e028759f2	DX广武东路-李家院R205101	DX广武东路-李家院R205101	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.590249	30.440819	51.150.205.101	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.301	\N	\N	\N	\N	f	\N
2bee726c-6ad2-4702-9689-93d078fb4a51	DX广武东路海宁皮革城对面200090	DX广武东路海宁皮革城对面200090	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604021	30.440251	51.150.200.90	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.302	\N	\N	\N	\N	f	\N
6043a3a2-bdc8-430c-9f89-188fa4274be0	DX广武路-天成中街L205099	DX广武路-天成中街L205099	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592279	30.441318	51.150.205.99	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.304	\N	\N	\N	\N	f	\N
23263206-d16d-4bfe-a113-e9e3df20e4a2	DX广武路-天成中街R205099	DX广武路-天成中街R205099	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592279	30.441318	51.150.205.99	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.305	\N	\N	\N	\N	f	\N
43e1217c-5a8a-49a7-b0c0-43c5aa4f8c5f	DX广武路-广华大道L205096	DX广武路-广华大道L205096	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.588009	30.43934	51.150.205.96	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.307	\N	\N	\N	\N	f	\N
d8fbb66d-247d-470a-bb35-57a67d90fa46	DX广武路-广华大道R205096	DX广武路-广华大道R205096	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.588009	30.43934	51.150.205.96	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.308	\N	\N	\N	\N	f	\N
e6d09157-2652-4018-9d61-025eb5645a0b	DX广武路-滴水岩206011	DX广武路-滴水岩206011	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61086	30.439718	51.150.206.11	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.31	\N	\N	\N	\N	f	\N
0b7b324f-7948-4f2c-ae51-6e41e375e03a	DX广武路-迎宾L205058	DX广武路-迎宾L205058	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607046	30.439907	51.150.205.58	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.311	\N	\N	\N	\N	f	\N
761c5dbf-50c3-4bb3-af6f-674ef5793ea7	DX广武路-迎宾R205058	DX广武路-迎宾R205058	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607046	30.439907	51.150.205.58	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.312	\N	\N	\N	\N	f	\N
4af14036-2a07-44e6-b441-f948542c7cb4	DX广武路下段加油站旁一203016	DX广武路下段加油站旁一203016	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.537199	30.478302	51.150.203.16	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.314	\N	\N	\N	\N	f	\N
097046a5-8a1d-4332-96d4-6731c2ecc0cc	DX广安南站入口左R205027	DX广安南站入口左R205027	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59251	30.452031	51.150.205.27	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.276	\N	\N	\N	\N	f	\N
ae93c9e3-f17f-486b-9ab8-4c4d15331f2c	DX广武路下段弯道处二203018	DX广武路下段弯道处二203018	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.538567	30.478923	51.150.203.18	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.317	\N	\N	\N	\N	f	\N
6ff3e3ed-08d7-47a0-b7fe-b9454a271ed7	DX广武路与桃园路丁字路口200088	DX广武路与桃园路丁字路口200088	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59768	30.441937	51.150.200.88	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.318	\N	\N	\N	\N	f	\N
d1324b55-8332-418a-8dae-0c38e9d226d7	DX广武路与渠河路路口207128	DX广武路与渠河路路口207128	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.618912	30.437656	51.150.207.128	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.32	\N	\N	\N	\N	f	\N
34642978-d049-4234-95da-d0f1da951482	DX广武路与渠河路路口二207129	DX广武路与渠河路路口二207129	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.618912	30.437656	51.150.207.129	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.321	\N	\N	\N	\N	f	\N
ee357c02-68f9-4818-b875-0dcf4f281def	DX广武路大沟村委会内路口203025	DX广武路大沟村委会内路口203025	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.573818	30.425022	51.150.203.25	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.322	\N	\N	\N	\N	f	\N
e28c8f88-4767-4ba7-a766-48b24a768b95	DX广武路大沟村委会内路口二207174	DX广武路大沟村委会内路口二207174	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.573818	30.425022	51.150.207.174	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.324	\N	\N	\N	\N	f	\N
e8d4bd29-e3d2-4743-8a15-90268d17453f	DX广武路平安驾校207178	DX广武路平安驾校207178	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.558548	30.418095	51.150.207.178	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.325	\N	\N	\N	\N	f	\N
6ce40aa6-a005-41c7-b080-ba88549d24ed	DX广武路平安驾校二207179	DX广武路平安驾校二207179	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.558548	30.418095	51.150.207.179	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.326	\N	\N	\N	\N	f	\N
c323ecc8-7af2-4974-aa52-4beebb5f615b	DX广武路插旗村路口207125	DX广武路插旗村路口207125	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.567235	30.423736	51.150.207.125	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.328	\N	\N	\N	\N	f	\N
ecf81825-cb7a-48bf-97ec-b196b6608f8f	DX广武路沪蓉高速桥下右205038	DX广武路沪蓉高速桥下右205038	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.595446	30.441825	51.150.205.38	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.329	\N	\N	\N	\N	f	\N
c84f0d49-b7b9-4ea2-af78-621217cad3e4	DX广武路沪蓉高速桥下右R205038	DX广武路沪蓉高速桥下右R205038	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.595446	30.441825	51.150.205.38	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.331	\N	\N	\N	\N	f	\N
aaca1f21-9ac1-49b5-8111-419f81dc6176	DX广武路沪蓉高速桥下左202050	DX广武路沪蓉高速桥下左202050	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594804	30.44188	51.150.202.50	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.332	\N	\N	\N	\N	f	\N
98b3c2d3-3933-4ee7-9dbb-eaa2ef51f912	DX广武路窑湾街L206038	DX广武路窑湾街L206038	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624368	30.441858	51.150.206.38	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.333	\N	\N	\N	\N	f	\N
19980a52-19a7-4653-91fa-498414ec6aa1	DX广武路窑湾街R206039	DX广武路窑湾街R206039	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624368	30.441858	51.150.206.39	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.335	\N	\N	\N	\N	f	\N
98bac4e9-e03a-4fb0-99f9-f5909006d41a	DX广武路车管所门口200102	DX广武路车管所门口200102	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.585378	30.438399	51.150.200.102	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.336	\N	\N	\N	\N	f	\N
9fc9c74a-d5fc-420e-aa20-0e4b1ea2377d	DX广武路车管所门口201067	DX广武路车管所门口201067	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.585378	30.438399	51.150.201.67	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.337	\N	\N	\N	\N	f	\N
33613d25-3a9c-4a05-9920-5f01b173a64c	DX广武路银昆高速桥下一203012	DX广武路银昆高速桥下一203012	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.577135	30.433892	51.150.203.12	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.339	\N	\N	\N	\N	f	\N
6af32713-e95e-4c3d-a3b0-431132516341	DX广武路银昆高速桥下二207124	DX广武路银昆高速桥下二207124	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.577135	30.433892	51.150.207.124	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.34	\N	\N	\N	\N	f	\N
78878858-f81e-4988-bc6e-27026e04a214	DX广武路高速路桥旁200099	DX广武路高速路桥旁200099	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596165	30.442167	51.150.200.99	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.341	\N	\N	\N	\N	f	\N
d64be4cc-8924-410b-baac-8963db6d18d6	DX广福医院大门左202054	DX广福医院大门左202054	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594187	30.441615	51.150.202.54	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.343	\N	\N	\N	\N	f	\N
9244770a-4eaf-47d8-8f32-2a5bdd67fc6c	DX广福医院大门左R202054	DX广福医院大门左R202054	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594187	30.441615	51.150.202.54	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.344	\N	\N	\N	\N	f	\N
32df3b19-5d27-46bb-85e4-71028eba2171	DX广福医院帝谷右202115	DX广福医院帝谷右202115	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59506	30.440597	51.150.202.115	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.346	\N	\N	\N	\N	f	\N
77d6e57b-5128-47a3-916e-e7164255884b	DX广福医院物流园右202060	DX广福医院物流园右202060	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594039	30.442478	51.150.202.60	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.347	\N	\N	\N	\N	f	\N
37b0a3f3-2bc2-43f0-a4c1-6e531a7a04a9	DX广福医院物流左202053	DX广福医院物流左202053	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593829	30.442368	51.150.202.53	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.348	\N	\N	\N	\N	f	\N
99ce5d1e-4e95-4aef-b37c-33f746092e0c	DX广福医院路口L205094	DX广福医院路口L205094	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59476	30.441357	51.150.205.94	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.35	\N	\N	\N	\N	f	\N
14288da7-1c15-482a-a050-8bc35f027070	DX广福医院路口R205095	DX广福医院路口R205095	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59477	30.441347	51.150.205.95	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.351	\N	\N	\N	\N	f	\N
4934caf1-2b80-476b-a6e7-f8ef1991b11f	DX广福医院车管所右202055	DX广福医院车管所右202055	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593879	30.441528	51.150.202.55	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.353	\N	\N	\N	\N	f	\N
a7fa5f77-a787-4656-9f6d-b2c85d1761cd	DX广武路下段弯道处一203015	DX广武路下段弯道处一203015	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.528113	30.479446	51.150.203.15	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.315	\N	\N	\N	\N	f	\N
9d26b432-0b8e-4309-8c90-f302f0efc591	DX广福卫生院204102	DX广福卫生院204102	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624508	30.445499	51.150.204.102	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.355	\N	\N	\N	\N	f	\N
ab4d26d2-35f6-4a25-8078-938341fc4dc6	DX广福卫生院R204102	DX广福卫生院R204102	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624508	30.445499	51.150.204.102	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.357	\N	\N	\N	\N	f	\N
92bb93c0-8b23-45cd-b68e-645edeba8584	DX广职院大门230115	DX广职院大门230115	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674215	30.488407	51.151.230.115	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.358	\N	\N	\N	\N	f	\N
af9acbdd-daf8-4128-b6ed-2207573303e4	DX广职院大门230116	DX广职院大门230116	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674279	30.488435	51.151.230.116	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.359	\N	\N	\N	\N	f	\N
b27856d1-bf3f-4c89-bb65-a564421ea2e9	DX广门G85高速桥207162	DX广门G85高速桥207162	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.574429	30.472283	51.150.207.162	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.361	\N	\N	\N	\N	f	\N
f83d65ff-0c10-4ab6-b397-97c1492d1480	DX广门G85高速桥二201028	DX广门G85高速桥二201028	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.574429	30.472283	51.150.201.28	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.362	\N	\N	\N	\N	f	\N
1297835e-eff8-4fde-a25f-1422049b6d0f	DX广门三合村六队201034	DX广门三合村六队201034	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593117	30.472956	51.150.201.34	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.364	\N	\N	\N	\N	f	\N
3d58a85d-cad3-4626-a9eb-cffb8b7afbee	DX广门三合活动室旁201035	DX广门三合活动室旁201035	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596876	30.473055	51.150.201.35	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.365	\N	\N	\N	\N	f	\N
8cf08682-cc54-4327-a268-469505e38c66	DX广门会文村七组201031	DX广门会文村七组201031	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.582487	30.468122	51.150.201.31	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.367	\N	\N	\N	\N	f	\N
43146aee-dcdf-43e7-85df-48486e4dd8e6	DX广门入城方向205247	DX广门入城方向205247	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.581253	30.463981	51.150.205.247	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.368	\N	\N	\N	\N	f	\N
a86444d0-59d2-496e-ae13-85c6b1b74e7c	DX广门出城方向205246	DX广门出城方向205246	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.581023	30.464071	51.150.205.246	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.369	\N	\N	\N	\N	f	\N
ec08b9d8-a645-41f2-b82f-614fedff0c03	DX广门小学围墙外201030	DX广门小学围墙外201030	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.573732	30.475496	51.150.201.30	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.371	\N	\N	\N	\N	f	\N
a48133d7-4d73-4817-ab73-5bce6cdc38b3	DX广门小学围墙边201029	DX广门小学围墙边201029	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.57237	30.475354	51.150.201.29	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.372	\N	\N	\N	\N	f	\N
6bbbbfb2-2bd0-4484-ab41-25acd794df9a	DX广门幼儿园201026	DX广门幼儿园201026	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5648	30.475695	51.150.201.26	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.374	\N	\N	\N	\N	f	\N
fa3757c6-1fce-42d1-8dc7-3a6eb73f3952	DX广门幼儿园内201027	DX广门幼儿园内201027	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.564336	30.475011	51.150.201.27	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.375	\N	\N	\N	\N	f	\N
fd670446-9dbe-4ec3-9e3d-0fdc19b4ccc0	DX广门银杏路201033	DX广门银杏路201033	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.588331	30.473778	51.150.201.33	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.376	\N	\N	\N	\N	f	\N
13525579-9b2c-4bd0-a6dc-7f4fd0aed52e	DX广门面坊路201032	DX广门面坊路201032	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.585992	30.471559	51.150.201.32	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.378	\N	\N	\N	\N	f	\N
e0e10902-871c-4b97-ad83-c0b276013517	DX广高-中迪205088	DX广高-中迪205088	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603274	30.452169	51.150.205.88	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.379	\N	\N	\N	\N	f	\N
2be4e8a0-951e-423c-91a2-bc7c96cdf2f6	DX广高-中迪205089	DX广高-中迪205089	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603274	30.452159	51.150.205.89	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.38	\N	\N	\N	\N	f	\N
96b1dff1-c393-4427-b3ce-cb2e5cbcd640	DX广高-合力社区A205122	DX广高-合力社区A205122	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58855	30.461735	51.150.205.122	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.382	\N	\N	\N	\N	f	\N
76b094c3-f6ce-4ff2-acc7-401ec1c3f8c4	DX广高-合力社区B205123	DX广高-合力社区B205123	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.591551	30.464554	51.150.205.123	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.383	\N	\N	\N	\N	f	\N
4929840b-4199-4d8a-b9b9-6d27175e5141	DX广高-合力社区C205124	DX广高-合力社区C205124	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592181	30.466234	51.150.205.124	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.384	\N	\N	\N	\N	f	\N
379a7b30-8351-444c-920e-86c4a975b8cc	DX广高-合力社区E205126	DX广高-合力社区E205126	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594821	30.470715	51.150.205.126	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.386	\N	\N	\N	\N	f	\N
cca30e76-e7f0-4469-b8e6-674171878e14	DX广高中迪枣山右202102	DX广高中迪枣山右202102	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603174	30.451439	51.150.202.102	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.387	\N	\N	\N	\N	f	\N
92e1e3d4-77b9-4d80-9149-905a0d6f4d81	DX广高中迪枣山左202166	DX广高中迪枣山左202166	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603374	30.451309	51.150.202.166	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.388	\N	\N	\N	\N	f	\N
7288eb99-87cd-4042-8e84-1c7e89c82a6b	DX广高新城大门左绿化带内201072	DX广高新城大门左绿化带内201072	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.611042	30.445893	51.150.201.72	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.39	\N	\N	\N	\N	f	\N
3a0e700d-324e-4ce2-9a95-235a01c5e0ae	DX广高桃园广门左2020141	DX广高桃园广门左2020141	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598742	30.45483	51.150.202.141	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.391	\N	\N	\N	\N	f	\N
477975f4-44c6-405e-b2ee-eeb3d820e764	DX广高桃园枣山右202099	DX广高桃园枣山右202099	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599372	30.45433	51.150.202.99	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.392	\N	\N	\N	\N	f	\N
879a4098-899b-4a31-a409-e49ac7c37bf1	DX广高桃园枣山右202101	DX广高桃园枣山右202101	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598762	30.45393	51.150.202.101	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.394	\N	\N	\N	\N	f	\N
a20c9d0d-70f6-42c4-a795-d104f279e261	DX广福医院车管所左202052	DX广福医院车管所左202052	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594039	30.441258	51.150.202.52	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:39.354	\N	\N	\N	\N	f	\N
7f5d274d-6a36-4041-a8a7-c95bbd2c78a5	DX广高路鹭岛国际L205113	DX广高路鹭岛国际L205113	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598542	30.45501	51.150.205.113	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.397	\N	\N	\N	\N	f	\N
18911353-7a3c-44e7-9804-55e6f12f5abd	DX广高路鹭岛国际R205113	DX广高路鹭岛国际R205113	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598542	30.45501	51.150.205.113	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.398	\N	\N	\N	\N	f	\N
6cd16b1b-06d1-4153-bdeb-081158a0e808	DX建明中路帝谷后面路口207131	DX建明中路帝谷后面路口207131	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599207	30.437318	51.150.207.131	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.399	\N	\N	\N	\N	f	\N
12e4cf2c-4eea-4c5d-bcb2-bf55374fd3ef	DX建明中路帝谷后面路口二207161	DX建明中路帝谷后面路口二207161	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599207	30.437318	51.150.207.161	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.401	\N	\N	\N	\N	f	\N
524a1ca6-9279-4b2c-bc22-10c5268504fa	DX建民中路盈科医药斜对面201050	DX建民中路盈科医药斜对面201050	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.589866	30.448291	51.150.201.50	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.402	\N	\N	\N	\N	f	\N
a0fc460c-76a0-4ccb-b4a5-f836e1f83b0e	DX建民中路盐业中心斜对面201049	DX建民中路盐业中心斜对面201049	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593967	30.442441	51.150.201.49	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.403	\N	\N	\N	\N	f	\N
37e853e3-b343-4cb3-b5e0-6aa8c09a961d	DX建民中路铁路涵洞处201089	DX建民中路铁路涵洞处201089	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.585716	30.453025	51.150.201.89	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.405	\N	\N	\N	\N	f	\N
c0e8410d-5f04-43ef-9b8e-ea91a2a4d972	DX建民路加油站斜对面201086	DX建民路加油站斜对面201086	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592987	30.443884	51.150.201.86	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.406	\N	\N	\N	\N	f	\N
af5c194b-3055-45d8-be2e-5119098d588c	DX思源农商银行对面电警杆上200089	DX思源农商银行对面电警杆上200089	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605004	30.439976	51.150.200.89	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.408	\N	\N	\N	\N	f	\N
31acf467-54b9-4770-8f35-bbb1cf77a70b	DX感恩广场西北角229049	DX感恩广场西北角229049	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.686768	30.502805	51.151.229.49	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.409	\N	\N	\N	\N	f	\N
5b5703cb-d453-43f8-843c-0f6d7c3a564b	DX执法检查区205148	DX执法检查区205148	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605495	30.439826	51.150.205.148	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.411	\N	\N	\N	\N	f	\N
8eefee82-02a1-4832-a5ec-577b03085f53	DX护安中学大门230162	DX护安中学大门230162	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674679	30.492384	51.151.230.162	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.412	\N	\N	\N	\N	f	\N
0dce7265-0e83-452c-998b-0bdb0941056d	DX护安中学大门230163	DX护安中学大门230163	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674679	30.492384	51.151.230.163	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.413	\N	\N	\N	\N	f	\N
9228086a-48fd-4767-9553-cbf2a5848404	DX护安中学大门230164	DX护安中学大门230164	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674679	30.492384	51.151.230.164	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.415	\N	\N	\N	\N	f	\N
557b6955-5b5d-43db-914e-f5f9fcf8619a	DX护安中学大门230164R	DX护安中学大门230164R	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.674679	30.492384	51.151.230.164	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.416	\N	\N	\N	\N	f	\N
4e7ecf6b-51f3-42ec-88ae-71d869acf791	DX护安派出所230034	DX护安派出所230034	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.693385	30.504253	51.151.230.34	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.417	\N	\N	\N	\N	f	\N
89fe42d5-32d6-4b4b-835d-8782adcd4a7b	DX护安派出所230035	DX护安派出所230035	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.693385	30.504253	51.151.230.35	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.419	\N	\N	\N	\N	f	\N
7754aab5-97dd-452c-82c6-9c529d0953da	DX护安镇大龙大桥桥头228100	DX护安镇大龙大桥桥头228100	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.700359	30.516514	51.151.228.100	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.42	\N	\N	\N	\N	f	\N
ce8e320f-ca37-46f5-94cf-a6e2a7192b1a	DX护安镇大龙大桥桥头R228100	DX护安镇大龙大桥桥头R228100	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.700359	30.516514	51.151.228.100	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.422	\N	\N	\N	\N	f	\N
02620cac-b7f3-473f-9f6f-47f3add0aabc	DX护安镇大龙大桥桥头二228101	DX护安镇大龙大桥桥头二228101	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.700359	30.516514	51.151.228.101	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.423	\N	\N	\N	\N	f	\N
d63c057f-e1bf-4c26-ba8e-a72ce868390c	DX护安镇大龙大桥桥头二R228101	DX护安镇大龙大桥桥头二R228101	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.700359	30.516514	51.151.228.101	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.425	\N	\N	\N	\N	f	\N
14da473f-ab42-4263-b641-533733ff4d1a	DX护安镇政府230036	DX护安镇政府230036	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.701816	30.504727	51.151.230.36	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.426	\N	\N	\N	\N	f	\N
25ee0c98-f59c-4de0-8eda-acbae1fc1915	DX拘留所大门右侧201059	DX拘留所大门右侧201059	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.584797	30.435802	51.150.201.59	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.427	\N	\N	\N	\N	f	\N
cee1cbf0-d1ba-4810-b48d-3dd7bd3476a9	DX拱桥村科塔大道路口230196	DX拱桥村科塔大道路口230196	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.856363	30.512687	51.151.230.196	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.429	\N	\N	\N	\N	f	\N
9cf4bc38-d050-4f19-91ea-ebb0f1a6f1b5	DX拱桥村科塔大道路口230197	DX拱桥村科塔大道路口230197	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.856362	30.512687	51.151.230.197	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.43	\N	\N	\N	\N	f	\N
45430596-0630-4f9a-a687-1f7291c50b65	DX政务中心大门口230082	DX政务中心大门口230082	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668576	30.470619	51.151.230.82	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.432	\N	\N	\N	\N	f	\N
daac4edb-30a4-4c2c-9b59-f5a35f2e4378	DX政务中心大门口R230082	DX政务中心大门口R230082	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668576	30.470619	51.151.230.82	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.433	\N	\N	\N	\N	f	\N
318e6c7f-4343-45fc-b41b-4af090b543ce	DX广高路与荷花街路口二204115	DX广高路与荷花街路口二204115	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.591721	30.458756	51.150.204.115	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.395	\N	\N	\N	\N	f	\N
ef840289-f2fc-44d3-abfe-43ea0c0d12b4	DX文化街左侧202105	DX文化街左侧202105	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.610099	30.447509	51.150.202.105	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.436	\N	\N	\N	\N	f	\N
53e64288-23ab-4a2e-92b8-bc72f90d7dfa	DX文化街左侧202106	DX文化街左侧202106	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.610079	30.447489	51.150.202.106	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.437	\N	\N	\N	\N	f	\N
de825f15-f850-41cb-88fc-aed750a7b0c1	DX新奎阁大桥桥头右侧230074	DX新奎阁大桥桥头右侧230074	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664739	30.486675	51.151.230.74	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.439	\N	\N	\N	\N	f	\N
3ffb307c-d562-4d2c-be58-48966f8059a5	DX新奎阁大桥桥头左侧230070	DX新奎阁大桥桥头左侧230070	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664739	30.486675	51.151.230.70	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.44	\N	\N	\N	\N	f	\N
a7b94b5b-a320-4ba1-99dd-c838da45b63b	DX新桥乡政府大楼顶229054	DX新桥乡政府大楼顶229054	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.847315	30.496929	51.151.229.54	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.441	\N	\N	\N	\N	f	\N
db243a9c-9ee9-4a88-8c0b-eb6b6c336130	DX新桥乡政府大楼顶229055	DX新桥乡政府大楼顶229055	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.847315	30.496929	51.151.229.55	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.443	\N	\N	\N	\N	f	\N
c9526fc7-4243-4fad-be0e-02084cb0d845	DX新桥乡政府大楼顶229056	DX新桥乡政府大楼顶229056	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.847038	30.497132	51.151.229.56	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.444	\N	\N	\N	\N	f	\N
0c06b421-875e-46c6-872e-b833d064fedc	DX新桥乡政府大楼顶R229054	DX新桥乡政府大楼顶R229054	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.847315	30.496929	51.151.229.54	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.446	\N	\N	\N	\N	f	\N
f796edef-9032-4590-9b58-22a944a1aa15	DX新桥乡政府大楼顶R229055	DX新桥乡政府大楼顶R229055	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.847315	30.496929	51.151.229.55	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.447	\N	\N	\N	\N	f	\N
c488d352-f6e6-46c1-b497-8df58f2165da	DX新桥派出所230010	DX新桥派出所230010	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.848859	30.499215	51.151.230.10	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.448	\N	\N	\N	\N	f	\N
dedd5923-ece1-42b7-b10f-75605078d843	DX旭岩入城方向205231	DX旭岩入城方向205231	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59251	30.455502	51.150.205.231	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.45	\N	\N	\N	\N	f	\N
38e5f729-3693-43fd-bca1-21de547d94f7	DX旭岩出城方向205230	DX旭岩出城方向205230	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59194	30.456062	51.150.205.230	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.451	\N	\N	\N	\N	f	\N
c58eaf65-fbed-4613-af85-6a8ddc344e32	DX旭岩安置房大门L205127	DX旭岩安置房大门L205127	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58901	30.460714	51.150.205.127	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.452	\N	\N	\N	\N	f	\N
50b916da-7d74-4466-bcc5-51c75d7c6aca	DX旭岩安置房大门R205128	DX旭岩安置房大门R205128	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.589	30.460724	51.150.205.128	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.454	\N	\N	\N	\N	f	\N
e38c11fe-ebfb-405f-b53d-795276647e4d	DX旭岩安置房红绿灯路口201079	DX旭岩安置房红绿灯路口201079	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.591376	30.458625	51.150.201.79	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.455	\N	\N	\N	\N	f	\N
ea179186-e1f5-45ac-9c53-66c39c9e83d0	DX时代君临阁大门口230089	DX时代君临阁大门口230089	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.667452	30.47827	51.151.230.89	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.456	\N	\N	\N	\N	f	\N
3d826e15-97d4-45f5-8ae7-f06571febc62	DX时代君临阁大门口230090	DX时代君临阁大门口230090	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.667452	30.47827	51.151.230.90	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.458	\N	\N	\N	\N	f	\N
793d30f5-ba8c-408f-a479-d2c0807294e3	DX时代天骄入城方向205229	DX时代天骄入城方向205229	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58854	30.455473	51.150.205.229	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.459	\N	\N	\N	\N	f	\N
69c45e1e-0bac-4749-b2f5-e0afc833e069	DX时代天骄出城方向205228	DX时代天骄出城方向205228	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58785	30.455974	51.150.205.228	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.461	\N	\N	\N	\N	f	\N
63932c6b-4ee5-4ede-ab52-5a030c8c7c6d	DX时代西溪里大门旁207145	DX时代西溪里大门旁207145	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61652	30.455771	51.150.207.145	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.462	\N	\N	\N	\N	f	\N
28d0fb1b-5bd1-422d-8bf6-b60d90929058	DX时代西溪里大门旁二207196	DX时代西溪里大门旁二207196	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61652	30.455771	51.150.207.196	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.464	\N	\N	\N	\N	f	\N
d974b554-d066-4e4c-ac72-ef3e22111286	DX智慧物流园北门红绿灯右203010	DX智慧物流园北门红绿灯右203010	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601899	30.424543	51.150.203.10	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.465	\N	\N	\N	\N	f	\N
8cace1f8-4363-4129-a71f-e9e3ae70233f	DX智慧物流园北门红绿灯左203017	DX智慧物流园北门红绿灯左203017	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601899	30.424543	51.150.203.17	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.466	\N	\N	\N	\N	f	\N
fb46c1d1-6d76-4c2f-923b-2d53f9f833e7	DX智翔新城大门口L205100	DX智翔新城大门口L205100	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592549	30.443519	51.150.205.100	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.468	\N	\N	\N	\N	f	\N
55d78d89-c48a-4969-92b8-de29b1424f98	DX智翔新城大门口R205100	DX智翔新城大门口R205100	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592549	30.443519	51.150.205.100	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.469	\N	\N	\N	\N	f	\N
74a59d8b-6a64-4f5c-8e13-4b9236ae6080	DX朝阳大道-深广大道230080	DX朝阳大道-深广大道230080	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.670952	30.481632	51.151.230.80	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.47	\N	\N	\N	\N	f	\N
71eae3ec-08c3-490e-bda8-11fe16fc811f	DX朝阳大道一5号路口229041	DX朝阳大道一5号路口229041	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.671519	30.485282	51.151.229.41	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.472	\N	\N	\N	\N	f	\N
b9442c51-755c-4a7d-b99c-bf5485c0394d	DX朝阳大道一奎阁大道230068	DX朝阳大道一奎阁大道230068	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.665622	30.474734	51.151.230.68	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.473	\N	\N	\N	\N	f	\N
3421ab75-9c67-4f12-9679-006ce5dd057c	DX文化街右侧202108	DX文化街右侧202108	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.610299	30.44781	51.150.202.108	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.434	\N	\N	\N	\N	f	\N
5055a1b7-fe17-4a0d-9fdd-35e9767b41d0	DX朝阳大道一法庭路230091	DX朝阳大道一法庭路230091	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668997	30.478765	51.151.230.91	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.476	\N	\N	\N	\N	f	\N
1a8adc09-28cd-453b-a020-36038fd92538	DX朝阳大道一法庭路230092	DX朝阳大道一法庭路230092	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668997	30.478765	51.151.230.92	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.477	\N	\N	\N	\N	f	\N
d03a7e94-8889-452f-baa4-4210f3d06f67	DX朝阳大道一法庭路230119	DX朝阳大道一法庭路230119	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668995	30.478765	51.151.230.119	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.479	\N	\N	\N	\N	f	\N
5076c240-9d17-4b5b-bfbc-694c84e3aef4	DX朝阳大道一深广大道230079	DX朝阳大道一深广大道230079	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.670952	30.481632	51.151.230.79	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.48	\N	\N	\N	\N	f	\N
4e56738d-7bdd-44fe-9205-6df0b7290605	DX朝阳大道一石滨路230066	DX朝阳大道一石滨路230066	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.663692	30.47	51.151.230.66	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.481	\N	\N	\N	\N	f	\N
4ca1e7e0-d744-480b-80e3-b1428a051beb	DX朝阳大道一石滨路230067	DX朝阳大道一石滨路230067	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.663692	30.47	51.151.230.67	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.483	\N	\N	\N	\N	f	\N
f21f91b2-07b5-4b28-aa17-0fa5385d316e	DX木桥街与枣山大道岔路口GD202219	DX木桥街与枣山大道岔路口GD202219	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.595861	30.45322	51.150.202.219	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.484	\N	\N	\N	\N	f	\N
0ec376af-1df6-4f65-b369-64d86b5eaa87	DX未来城入城方向205240	DX未来城入城方向205240	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597811	30.444117	51.150.205.240	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.486	\N	\N	\N	\N	f	\N
9badc3f0-e82f-4beb-a09a-1a10f3ba0ecd	DX未来城出城方向205241	DX未来城出城方向205241	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597881	30.444037	51.150.205.241	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.487	\N	\N	\N	\N	f	\N
30253481-f7e2-45da-9d89-c3b8846ed947	DX机电职业技术学校门口200077	DX机电职业技术学校门口200077	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604574	30.447128	51.150.200.77	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.488	\N	\N	\N	\N	f	\N
2195e814-5034-40b2-960f-30debf5a8ca3	DX李家湾-严家街205106	DX李家湾-严家街205106	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.589119	30.44232	51.150.205.106	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.49	\N	\N	\N	\N	f	\N
909db0a7-eb09-4506-a7e4-cf12d9235f86	DX李家湾-刘家院L205104	DX李家湾-刘家院L205104	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58742	30.444601	51.150.205.104	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.491	\N	\N	\N	\N	f	\N
6b7f9c01-0b8b-4a71-a33f-9fc414d3520a	DX李家湾-刘家院R205105	DX李家湾-刘家院R205105	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.587411	30.444581	51.150.205.105	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.492	\N	\N	\N	\N	f	\N
2f07067c-c0dd-4931-a2da-9b3698d59b54	DX枣园学府门口一205017	DX枣园学府门口一205017	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59089	30.464604	51.150.205.17	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.494	\N	\N	\N	\N	f	\N
86ea6bf9-9e87-4afc-b25a-b0c8a94c7f01	DX枣园学府门口一R205017	DX枣园学府门口一R205017	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59089	30.464604	51.150.205.17	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.495	\N	\N	\N	\N	f	\N
ac2c240d-882d-41cc-ab68-3ae149ea0cb1	DX枣园学府门口二205018	DX枣园学府门口二205018	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59089	30.464604	51.150.205.18	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.496	\N	\N	\N	\N	f	\N
7736e31a-dbb0-4b84-9c9e-ed2dbeea3022	DX枣园学府门口二R205018	DX枣园学府门口二R205018	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59089	30.464604	51.150.205.18	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.498	\N	\N	\N	\N	f	\N
2fc8fc9c-ad65-480f-9ac8-b52f8200278d	DX枣园集团公交站202155	DX枣园集团公交站202155	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598091	30.447408	51.150.202.155	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.499	\N	\N	\N	\N	f	\N
3fc327d1-8ce3-49a6-9f2b-60bf283c7af7	DX枣山-广场对面L205074	DX枣山-广场对面L205074	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59457	30.45415	51.150.205.74	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.501	\N	\N	\N	\N	f	\N
8749f5fe-7540-418b-ab2e-33d7bba902b0	DX枣山-广场对面R205075	DX枣山-广场对面R205075	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59456	30.45414	51.150.205.75	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.502	\N	\N	\N	\N	f	\N
2252f777-14d4-4453-aeb6-9e57c15e57e1	DX枣山-广高路L205078	DX枣山-广高路L205078	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58756	30.459865	51.150.205.78	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.503	\N	\N	\N	\N	f	\N
5457d29d-9e4c-431c-bae6-4f0da533cc64	DX枣山-广高路R205079	DX枣山-广高路R205079	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58754	30.459875	51.150.205.79	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.505	\N	\N	\N	\N	f	\N
cadf8a2f-e3ea-4b1d-8a94-59380096aa20	DX枣山-旭岩街L205111	DX枣山-旭岩街L205111	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594051	30.455841	51.150.205.111	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.506	\N	\N	\N	\N	f	\N
4d04c574-20e4-4956-a9b3-b94bc48c17f1	DX枣山-旭岩街R205112	DX枣山-旭岩街R205112	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59406	30.455811	51.150.205.112	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.507	\N	\N	\N	\N	f	\N
69686e46-0979-471b-950c-f1e171f44b8e	DX枣山-时代印象一期L205092	DX枣山-时代印象一期L205092	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59271	30.455281	51.150.205.92	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.509	\N	\N	\N	\N	f	\N
fe279f57-7699-46c2-ba87-b8a6dad458c6	DX枣山-时代印象一期R205093	DX枣山-时代印象一期R205093	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59271	30.455291	51.150.205.93	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.51	\N	\N	\N	\N	f	\N
38680e30-6632-4e4c-9731-0eb22fed57ab	DX枣山-时代天骄二期L205090	DX枣山-时代天骄二期L205090	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59277	30.455591	51.150.205.90	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.511	\N	\N	\N	\N	f	\N
a698412f-d4d5-4f0c-8bd4-4fbb862b2015	DX枣山-时代天骄二期R205091	DX枣山-时代天骄二期R205091	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59277	30.455591	51.150.205.91	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.513	\N	\N	\N	\N	f	\N
2ba32521-09c2-4a07-9529-6b205047f264	DX朝阳大道一法庭路230086	DX朝阳大道一法庭路230086	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668997	30.478765	51.151.230.86	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.474	\N	\N	\N	\N	f	\N
1ebe4844-8c2f-40ca-9e40-67ba4b098ae2	DX枣山-木桥街L205072	DX枣山-木桥街L205072	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596871	30.452499	51.150.205.72	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.515	\N	\N	\N	\N	f	\N
2db963e1-c9b0-4cc0-bdf7-6e7caf73d5a0	DX枣山-木桥街R205073	DX枣山-木桥街R205073	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596861	30.452509	51.150.205.73	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.517	\N	\N	\N	\N	f	\N
9b148cda-4da8-45a1-956e-eb894939834f	DX枣山-桃源路L205070	DX枣山-桃源路L205070	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599292	30.450819	51.150.205.70	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.518	\N	\N	\N	\N	f	\N
d3248f9e-d68f-4213-9e4d-485780c240b7	DX枣山-桃源路R205071	DX枣山-桃源路R205071	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599292	30.450799	51.150.205.71	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.521	\N	\N	\N	\N	f	\N
07348c39-6232-44f9-b1bc-281482523d16	DX枣山-滴水岩L205118	DX枣山-滴水岩L205118	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61093	30.442669	51.150.205.118	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.522	\N	\N	\N	\N	f	\N
b300d453-3fd6-4228-bff0-5276f9e4c847	DX枣山-滴水岩R205119	DX枣山-滴水岩R205119	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61089	30.442639	51.150.205.119	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.524	\N	\N	\N	\N	f	\N
c3b9c11a-7beb-42a4-9046-93e37fba7ff1	DX枣山-蚕房湾AL205083	DX枣山-蚕房湾AL205083	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600612	30.449708	51.150.205.83	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.525	\N	\N	\N	\N	f	\N
594f1eec-aed3-47ea-89f8-8327191ee7bb	DX枣山-蚕房湾AR205084	DX枣山-蚕房湾AR205084	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600622	30.449698	51.150.205.84	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.527	\N	\N	\N	\N	f	\N
ece80a67-201d-4ad2-842f-7c4b137f1109	DX枣山-蚕房湾L205067	DX枣山-蚕房湾L205067	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601883	30.448978	51.150.205.67	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.528	\N	\N	\N	\N	f	\N
fe9e334e-f1bb-4b1c-a7e4-9fdbed1a1ff3	DX枣山-蚕房湾R205068	DX枣山-蚕房湾R205068	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601873	30.448968	51.150.205.68	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.529	\N	\N	\N	\N	f	\N
9be11f1a-f455-40e9-94b7-1d2b02eea409	DX枣山印象大门202194	DX枣山印象大门202194	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600982	30.449408	51.150.202.194	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.531	\N	\N	\N	\N	f	\N
108c3109-0872-481f-b823-837164c4940e	DX枣山印象大门R202194	DX枣山印象大门R202194	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600982	30.449408	51.150.202.194	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.532	\N	\N	\N	\N	f	\N
65f9c86a-a7d1-4b0c-9244-d3f3031d1445	DX枣山大道与桃园路十字路口201077	DX枣山大道与桃园路十字路口201077	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597801	30.451572	51.150.201.77	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.533	\N	\N	\N	\N	f	\N
4a966128-2fa0-412e-b77e-5f11604e7de8	DX枣山大道与桃源路十字路口201076	DX枣山大道与桃源路十字路口201076	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597801	30.451572	51.150.201.76	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.535	\N	\N	\N	\N	f	\N
00a84236-1695-4ed3-b0da-b302a0c59baa	DX枣山大道东段菜市场右斑马线202085	DX枣山大道东段菜市场右斑马线202085	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.588039	30.443731	51.150.202.85	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.537	\N	\N	\N	\N	f	\N
96c80a93-52b6-4ea7-a1be-4c016355b53c	DX枣山大道东段菜市场左斑马线202084	DX枣山大道东段菜市场左斑马线202084	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.587799	30.444191	51.150.202.84	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.538	\N	\N	\N	\N	f	\N
f33cec34-9d20-4fb3-a226-9d6a24675c74	DX枣山大道安置房大门左对面200080	DX枣山大道安置房大门左对面200080	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607307	30.445039	51.150.200.80	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.539	\N	\N	\N	\N	f	\N
6f3281a1-ac36-4870-bcc9-0836dd0dbcee	DX枣山大道时代天骄大门右侧201078	DX枣山大道时代天骄大门右侧201078	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.590465	30.457098	51.150.201.78	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.541	\N	\N	\N	\N	f	\N
3ee0d231-2ad8-4fbd-a672-d00972c00e4a	DX枣山大道西段201048	DX枣山大道西段201048	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.589867	30.457573	51.150.201.48	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.542	\N	\N	\N	\N	f	\N
86a7c567-be84-4d63-84fe-b6ec39b35da8	DX枣山小学公交站202158	DX枣山小学公交站202158	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604525	30.451509	51.150.202.158	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.543	\N	\N	\N	\N	f	\N
db2bb2b7-018f-4efd-9067-7a0496145033	DX枣山木桥旭岩左202143	DX枣山木桥旭岩左202143	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59574	30.45306	51.150.202.143	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.545	\N	\N	\N	\N	f	\N
269cff4d-b8a1-466d-87ee-077690bd2abf	DX枣山木桥迎宾右202142	DX枣山木桥迎宾右202142	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596331	30.45258	51.150.202.142	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.546	\N	\N	\N	\N	f	\N
71f73c86-90d8-433e-9722-65813afae44f	DX枣山木桥迎宾左206197	DX枣山木桥迎宾左206197	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596581	30.45277	51.150.206.197	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.548	\N	\N	\N	\N	f	\N
c5005a9c-10dd-460a-bde7-1c42b0d48826	DX枣山枣罗桃园右202045	DX枣山枣罗桃园右202045	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604835	30.446998	51.150.202.45	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.549	\N	\N	\N	\N	f	\N
318bb47a-d310-4fe8-aa14-d04c743eb171	DX枣山枣罗桃园左202195	DX枣山枣罗桃园左202195	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604635	30.446828	51.150.202.195	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.551	\N	\N	\N	\N	f	\N
85c1d06b-2507-48a3-b164-41646c7f0b4e	DX枣山枣罗街迎宾右202127	DX枣山枣罗街迎宾右202127	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605695	30.446098	51.150.202.127	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.552	\N	\N	\N	\N	f	\N
fcf9d8ed-16ba-4839-a08e-0037a708e892	DX枣山枣罗迎宾右202128	DX枣山枣罗迎宾右202128	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605685	30.446088	51.150.202.128	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.554	\N	\N	\N	\N	f	\N
e12b022f-29e9-44ec-adc8-f8476a77105a	DX枣山枣罗迎宾左202119	DX枣山枣罗迎宾左202119	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605915	30.446258	51.150.202.119	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.555	\N	\N	\N	\N	f	\N
c00ce155-8a4d-4c64-9f04-af1cec6d456e	DX枣山-木桥街AR205077	DX枣山-木桥街AR205077	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5955	30.45318	51.150.205.77	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:39.514	\N	\N	\N	\N	f	\N
e25a59b4-205a-46ce-b615-b3f87994c2d8	DX枣山桃园-迎宾左205032	DX枣山桃园-迎宾左205032	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598841	30.451989	51.150.205.32	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.559	\N	\N	\N	\N	f	\N
aeb38c91-e217-4961-907c-851de4c38828	DX枣山桃园-迎宾左R205032	DX枣山桃园-迎宾左R205032	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598841	30.451989	51.150.205.32	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.56	\N	\N	\N	\N	f	\N
5360ad4e-77ec-4c22-8575-37b06c19c51d	DX枣山桃园广高左202066	DX枣山桃园广高左202066	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598581	30.451999	51.150.202.66	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.561	\N	\N	\N	\N	f	\N
4682946a-7eab-44fe-9007-ef606e85119d	DX枣山桃园站前左202139	DX枣山桃园站前左202139	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598691	30.450659	51.150.202.139	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.563	\N	\N	\N	\N	f	\N
048b6b4e-b449-4b1e-b17c-e6c6696bcf81	DX枣山桃园迎宾右202140	DX枣山桃园迎宾右202140	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599021	30.450749	51.150.202.140	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.564	\N	\N	\N	\N	f	\N
405a2561-3bec-4f50-b2c3-1cf44c4d71f1	DX枣山派出所205063	DX枣山派出所205063	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605715	30.446298	51.150.205.63	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.566	\N	\N	\N	\N	f	\N
ae71fc7d-4ba6-485a-8bc0-e153c7572bfc	DX枣山蚕房-迎宾右202049	DX枣山蚕房-迎宾右202049	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601763	30.448838	51.150.202.49	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.567	\N	\N	\N	\N	f	\N
08b7cccb-2d8e-433b-91c3-a59e5def6d60	DX枣山蚕房广高右202130	DX枣山蚕房广高右202130	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601943	30.449748	51.150.202.130	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.569	\N	\N	\N	\N	f	\N
cacc21be-ec6a-46f9-bc4e-2f8ab0229ec1	DX枣山蚕房广高左202129	DX枣山蚕房广高左202129	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601773	30.449868	51.150.202.129	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.57	\N	\N	\N	\N	f	\N
3b6a5107-e305-4ade-bedc-79d9edbf20bf	DX枣山蚕房桃园右202144	DX枣山蚕房桃园右202144	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600882	30.449748	51.150.202.144	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.572	\N	\N	\N	\N	f	\N
7ca9ca63-216a-49c3-b33f-23545d32d17e	DX枣山蚕房桃园右202203	DX枣山蚕房桃园右202203	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600892	30.449738	51.150.202.203	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.573	\N	\N	\N	\N	f	\N
8dfcf051-99b9-4061-8425-c17941fcec81	DX枣山蚕房湾迎宾左202040	DX枣山蚕房湾迎宾左202040	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601943	30.449048	51.150.202.40	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.574	\N	\N	\N	\N	f	\N
f8ffd7a2-058c-40a4-9cdb-0318f3766af5	DX枣山蚕房湾迎宾左202041	DX枣山蚕房湾迎宾左202041	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601162	30.448938	51.150.202.41	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.576	\N	\N	\N	\N	f	\N
10e0cae1-d16d-4056-a1b7-afc5ad0e1a62	DX枣山蚕房站前右202131	DX枣山蚕房站前右202131	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601012	30.449048	51.150.202.131	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.577	\N	\N	\N	\N	f	\N
9cdf6fb6-718c-41a0-8d69-4735abb9423e	DX枣山蚕房站前右202132	DX枣山蚕房站前右202132	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601002	30.449048	51.150.202.132	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.579	\N	\N	\N	\N	f	\N
9497dbf1-cf9c-43cf-9bd4-1f76d28d9711	DX枣山蚕房站前左202145	DX枣山蚕房站前左202145	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601162	30.448918	51.150.202.145	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.58	\N	\N	\N	\N	f	\N
a517e730-2c2f-4574-96c5-7f267ace43df	DX枣山街菜市场203011	DX枣山街菜市场203011	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.511696	30.471834	51.150.203.11	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.581	\N	\N	\N	\N	f	\N
59c98b29-d0ff-4d97-8f0f-5220968abc10	DX枣山镇农贸市场202161	DX枣山镇农贸市场202161	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607197	30.449889	51.150.202.161	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.583	\N	\N	\N	\N	f	\N
7baf5f5c-e49f-424f-808c-7a959bba2817	DX枣山镇农贸市场202162	DX枣山镇农贸市场202162	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607207	30.449889	51.150.202.162	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.584	\N	\N	\N	\N	f	\N
ee21b4cf-7cc4-422a-99f3-5aa7f2582554	DX枣山镇农贸市场R202161	DX枣山镇农贸市场R202161	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607197	30.449889	51.150.202.161	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.585	\N	\N	\N	\N	f	\N
8d36ec97-9daa-4725-9c10-ca8d505ea377	DX枣山镇卫生院202159	DX枣山镇卫生院202159	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608738	30.448609	51.150.202.159	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.587	\N	\N	\N	\N	f	\N
1957b1ae-2ffc-4f59-a8d2-0e4624575333	DX枣山镇卫生院202201	DX枣山镇卫生院202201	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608728	30.448609	51.150.202.201	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.588	\N	\N	\N	\N	f	\N
1524109c-9a3e-4995-ba52-44384cfffda7	DX枣山镇政府大门202103	DX枣山镇政府大门202103	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608278	30.449929	51.150.202.103	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.589	\N	\N	\N	\N	f	\N
857633fe-f2df-46f0-9788-f2c88aea674c	DX枣山镇政府大门202104	DX枣山镇政府大门202104	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608268	30.449949	51.150.202.104	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.591	\N	\N	\N	\N	f	\N
b848acb2-eda2-41ae-ad7d-9328779ce299	DX枣山镇政府大门R202103	DX枣山镇政府大门R202103	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608278	30.449929	51.150.202.103	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.592	\N	\N	\N	\N	f	\N
2c4b645c-6693-4797-a59e-9eeb23bde036	DX枣山镇老街公厕202160	DX枣山镇老街公厕202160	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607957	30.449239	51.150.202.160	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.594	\N	\N	\N	\N	f	\N
93faced3-5ec9-4325-894d-f180abb00499	DX枣彭大道与广高路交叉口201082	DX枣彭大道与广高路交叉口201082	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599336	30.454277	51.150.201.82	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.596	\N	\N	\N	\N	f	\N
d689218e-fdf4-4cdd-8e30-2c0f41ff741f	DX枣彭大道红绿灯处200085	DX枣彭大道红绿灯处200085	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598932	30.45466	51.150.200.85	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.597	\N	\N	\N	\N	f	\N
39cfe8d5-0739-4d5b-8693-b5977bf04806	DX枣山桃园-广高右R205031	DX枣山桃园-广高右R205031	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598851	30.451979	51.150.205.31	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.557	\N	\N	\N	\N	f	\N
82285fc2-3b90-4035-9114-b682a750b9b3	DX枣罗街路口R205016	DX枣罗街路口R205016	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605005	30.446948	51.150.205.16	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.6	\N	\N	\N	\N	f	\N
e0ee7fff-6906-45cc-981e-aeb6be615544	DX桃园时代天骄右202138	DX桃园时代天骄右202138	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598051	30.451759	51.150.202.138	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.601	\N	\N	\N	\N	f	\N
07e46916-b6cf-4368-b880-cb8382447330	DX桃园时代天骄左202200	DX桃园时代天骄左202200	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597801	30.451559	51.150.202.200	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.603	\N	\N	\N	\N	f	\N
26efce4b-4212-4687-a70e-94a03a456b86	DX桃园路万贯物业对面200086	DX桃园路万贯物业对面200086	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598441	30.4501	51.150.200.86	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.604	\N	\N	\N	\N	f	\N
1ebe0466-8ba2-440c-9f0f-773fcea84ea3	DX桃园路烟草公司对面200087	DX桃园路烟草公司对面200087	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597841	30.444677	51.150.200.87	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.605	\N	\N	\N	\N	f	\N
f1703aee-3918-488b-a7d6-496378b271a9	DX桃李湖滨亲子乐园207168	DX桃李湖滨亲子乐园207168	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.651109	30.434125	51.150.207.168	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.607	\N	\N	\N	\N	f	\N
c95d6ab5-6e83-49a6-9944-bd9fef566440	DX桃李湖滨亲子乐园R207168	DX桃李湖滨亲子乐园R207168	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.651109	30.434125	51.150.207.168	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.608	\N	\N	\N	\N	f	\N
c87eb261-08f4-4d10-90ee-1c1db401af2d	DX桃李湖滨北门T字路口二207167	DX桃李湖滨北门T字路口二207167	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.653862	30.43148	51.150.207.167	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.609	\N	\N	\N	\N	f	\N
a2e4dbac-4bd8-44ff-a263-a11538c63e97	DX桃李湖滨北门T字路口二R207167	DX桃李湖滨北门T字路口二R207167	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.653862	30.43148	51.150.207.167	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.611	\N	\N	\N	\N	f	\N
a2b89663-440f-459b-b3c3-628cd6d27fc6	DX正大集团230141	DX正大集团230141	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.670661	30.489847	51.151.230.141	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.612	\N	\N	\N	\N	f	\N
d13f506b-ea10-4daa-ae95-2d0a5c5ac73b	DX正大集团230142	DX正大集团230142	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.670661	30.489847	51.151.230.142	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.614	\N	\N	\N	\N	f	\N
de296c6e-21a5-4b57-9d83-2babd15ed67b	DX殡仪馆202027	DX殡仪馆202027	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.620642	30.434823	51.150.202.27	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.615	\N	\N	\N	\N	f	\N
701e3ca8-9e93-480a-91ed-b3fc67ad9cfb	DX比亚迪2号门230122	DX比亚迪2号门230122	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.686795	30.463462	51.151.230.122	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.617	\N	\N	\N	\N	f	\N
7ef83e38-1201-4525-b4c1-71ac41e37ac1	DX比亚迪宿舍楼230124	DX比亚迪宿舍楼230124	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.685274	30.462042	51.151.230.124	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.618	\N	\N	\N	\N	f	\N
3aab47d2-9f45-4822-95ea-072568c6ae8e	DX民路与刘家园路交叉口201087	DX民路与刘家园路交叉口201087	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.591433	30.446043	51.150.201.87	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.619	\N	\N	\N	\N	f	\N
c171ac1b-caf0-467d-81c5-8440c8a3512c	DX汽车南站公交站202174	DX汽车南站公交站202174	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597731	30.448308	51.150.202.174	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.621	\N	\N	\N	\N	f	\N
42c21e52-06e2-4ce9-886b-85874232ca26	DX汽车南站公交站202175	DX汽车南站公交站202175	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597711	30.448318	51.150.202.175	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.622	\N	\N	\N	\N	f	\N
84e43433-2a81-48d7-8f0e-c52e7e95c679	DX汽车南站公交站202183	DX汽车南站公交站202183	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59573	30.450009	51.150.202.183	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.624	\N	\N	\N	\N	f	\N
1727d0ef-b134-4682-a0a8-c08c53728616	DX汽车南站公交站202184	DX汽车南站公交站202184	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5957	30.449989	51.150.202.184	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.625	\N	\N	\N	\N	f	\N
09154986-fb7b-4e1f-8b3b-bca1f55e791b	DX汽车南站公交站R202175	DX汽车南站公交站R202175	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597711	30.448318	51.150.202.175	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.626	\N	\N	\N	\N	f	\N
d89d70ae-1113-4c95-9edd-294be8cc62b3	DX汽车南站公交站R202183	DX汽车南站公交站R202183	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59573	30.450009	51.150.202.183	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.628	\N	\N	\N	\N	f	\N
5e3dccae-0e1b-407f-b492-08a5d69a0501	DX汽车南站检票口202172	DX汽车南站检票口202172	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597151	30.450009	51.150.202.172	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.629	\N	\N	\N	\N	f	\N
fe1b220d-4f11-45c5-967f-2a587b1caf92	DX汽车南站检票口202173	DX汽车南站检票口202173	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597291	30.449889	51.150.202.173	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.631	\N	\N	\N	\N	f	\N
f544a035-302a-4e3c-a188-7b6677ed589d	DX汽车枢纽站公交车站台200098	DX汽车枢纽站公交车站台200098	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597072	30.449649	51.150.200.98	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.632	\N	\N	\N	\N	f	\N
f360082d-c7d2-4875-8458-265f252d4cc8	DX汽车枢纽站公交车站台200098-2	DX汽车枢纽站公交车站台200098-2	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597072	30.449649	51.150.200.98	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.633	\N	\N	\N	\N	f	\N
0890c71a-b23f-4a35-9224-c9dbdc3d0735	DX汽车枢纽站公交车站台200098-3	DX汽车枢纽站公交车站台200098-3	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597072	30.449649	51.150.200.98	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.635	\N	\N	\N	\N	f	\N
4dd12f0d-8d28-4054-96ee-da4842c3a22c	DX汽车站地下通道202179	DX汽车站地下通道202179	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59628	30.450439	51.150.202.179	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.636	\N	\N	\N	\N	f	\N
c2c6ca93-1c11-431f-bf2b-870220919c52	DX汽车站地下通道202180	DX汽车站地下通道202180	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59637	30.450539	51.150.202.180	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.638	\N	\N	\N	\N	f	\N
26200e6e-c888-4518-95c4-8085d53f93d6	DX枣罗街路口L205015	DX枣罗街路口L205015	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605015	30.446928	51.150.205.15	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.599	\N	\N	\N	\N	f	\N
c2a71a00-33cd-4214-919c-f815f8df8157	DX汽车站扶梯处202178	DX汽车站扶梯处202178	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59613	30.450309	51.150.202.178	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.641	\N	\N	\N	\N	f	\N
57191082-2b09-4c42-9734-897d9050105b	DX汽车站扶梯处R202178	DX汽车站扶梯处R202178	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59613	30.450309	51.150.202.178	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.642	\N	\N	\N	\N	f	\N
4a8277ef-54fb-46b6-a18c-cf14802396e1	DX汽车站自助售票厅202176	DX汽车站自助售票厅202176	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59628	30.450109	51.150.202.176	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.643	\N	\N	\N	\N	f	\N
1e4d52ee-8e20-4c3b-994a-5ff819b6f654	DX汽车站自助售票厅R202176	DX汽车站自助售票厅R202176	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59628	30.450109	51.150.202.176	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.645	\N	\N	\N	\N	f	\N
12ea2b04-2cee-4c97-b916-a4daa5079d3d	DX泰合国际外公交站台旁201084	DX泰合国际外公交站台旁201084	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600196	30.441329	51.150.201.84	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.646	\N	\N	\N	\N	f	\N
b8a44047-b966-4961-a936-f0f9ca2816b8	DX泰合尚品城旁201083	DX泰合尚品城旁201083	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598138	30.442022	51.150.201.83	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.648	\N	\N	\N	\N	f	\N
0c772ed3-2ddc-4076-b0d6-77e12e71d5cc	DX泰和国际公交站202036	DX泰和国际公交站202036	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600422	30.441236	51.150.202.36	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.649	\N	\N	\N	\N	f	\N
3d099ee8-4e0b-4f6b-9241-b2ec681ad819	DX泰和国际公交站202037	DX泰和国际公交站202037	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600402	30.441246	51.150.202.37	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.651	\N	\N	\N	\N	f	\N
bb59a179-79d1-4802-901e-680815d23719	DX泰和国际公交站R202037	DX泰和国际公交站R202037	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600402	30.441246	51.150.202.37	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.652	\N	\N	\N	\N	f	\N
a4cbb684-9f5d-4cc1-bc9c-626faeaf20e4	DX泰和国际商贸城右侧200092	DX泰和国际商贸城右侧200092	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600128	30.441361	51.150.200.92	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.653	\N	\N	\N	\N	f	\N
013e050a-8378-43bd-ab06-64151ab98afa	DX泰和国际商贸城左侧200091	DX泰和国际商贸城左侧200091	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604022	30.440252	51.150.200.91	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.655	\N	\N	\N	\N	f	\N
e2f3409c-ca71-4783-a488-bf677d541409	DX海宁皮草城202034	DX海宁皮草城202034	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604634	30.440246	51.150.202.34	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.656	\N	\N	\N	\N	f	\N
d31a8745-0f7b-447b-b960-442ec0ff3798	DX海宁皮草城202035	DX海宁皮草城202035	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604664	30.440256	51.150.202.35	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.658	\N	\N	\N	\N	f	\N
503c9224-fd39-447f-8574-8668d72562ca	DX消防队-广安区右205012	DX消防队-广安区右205012	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612982	30.448301	51.150.205.12	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.659	\N	\N	\N	\N	f	\N
87d27492-23f3-4c6f-b348-dc4a3381dc35	DX消防队-广安区右R205012	DX消防队-广安区右R205012	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612982	30.448301	51.150.205.12	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.66	\N	\N	\N	\N	f	\N
6f738a98-43a4-426e-b0d9-8d2f814a6667	DX消防队-广安区左205011	DX消防队-广安区左205011	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612782	30.448431	51.150.205.11	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.662	\N	\N	\N	\N	f	\N
20a0dc7d-22c3-4a93-b237-d577da30f041	DX消防队-广安区左205039	DX消防队-广安区左205039	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609519	30.444859	51.150.205.39	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.663	\N	\N	\N	\N	f	\N
cd47a3da-d41c-4499-baf7-e2ea84b1c471	DX消防队-广安区左205132	DX消防队-广安区左205132	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612742	30.448421	51.150.205.132	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.664	\N	\N	\N	\N	f	\N
0f40dbd1-409c-4556-b552-260890974d14	DX消防队-广安区左R205011	DX消防队-广安区左R205011	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612782	30.448431	51.150.205.11	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.666	\N	\N	\N	\N	f	\N
7cb801c6-c0f9-4769-b479-9b7f36b29b9b	DX消防队-广安区左R205039	DX消防队-广安区左R205039	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609519	30.444859	51.150.205.39	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.667	\N	\N	\N	\N	f	\N
534b12e5-d7fb-4798-b8a8-d9330c6f2429	DX消防队-广安区左R205132	DX消防队-广安区左R205132	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612742	30.448421	51.150.205.132	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.669	\N	\N	\N	\N	f	\N
b556995e-4831-47e5-8485-634a5424941e	DX消防队三中左202165	DX消防队三中左202165	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.611811	30.447	51.150.202.165	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.67	\N	\N	\N	\N	f	\N
07485ec4-eb89-4ac1-a1b9-2450fa064fbe	DX消防队入城方向205225	DX消防队入城方向205225	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612642	30.448181	51.150.205.225	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.671	\N	\N	\N	\N	f	\N
02855e70-81a1-4522-943a-76bec907bd9f	DX消防队出城方向205224	DX消防队出城方向205224	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.613093	30.448491	51.150.205.224	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.673	\N	\N	\N	\N	f	\N
058f11ac-b235-431a-8153-f32ae135c4ed	DX消防队枣山镇右202167	DX消防队枣山镇右202167	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.611991	30.44841	51.150.202.167	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.674	\N	\N	\N	\N	f	\N
53c550d3-b745-4c64-8791-510a2f5c878a	DX消防队枣山镇左202164	DX消防队枣山镇左202164	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.611661	30.44825	51.150.202.164	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.676	\N	\N	\N	\N	f	\N
1889b006-fe12-4eb9-8036-7d3a6d040e81	DX深广大夏对面骑行道230120	DX深广大夏对面骑行道230120	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.69289	30.465122	51.151.230.120	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.677	\N	\N	\N	\N	f	\N
623ad5d9-5405-46cc-9d30-0800955d9608	DX深广大道一超聚电池230107	DX深广大道一超聚电池230107	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.672181	30.480675	51.151.230.107	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.678	\N	\N	\N	\N	f	\N
578930b5-8f04-4010-91ea-b6ff6f55fc0c	DX汽车站地下通道202182	DX汽车站地下通道202182	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596481	30.450289	51.150.202.182	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:39.639	\N	\N	\N	\N	f	\N
16ed9d09-26d0-42e5-ae05-da67257574c7	DX深广大道云谷外230110	DX深广大道云谷外230110	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.687552	30.464936	51.151.230.110	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.681	\N	\N	\N	\N	f	\N
a1f2ef8d-860c-4f02-b6bc-33b8d59b77cb	DX渠江村6组一三桥9组229066	DX渠江村6组一三桥9组229066	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.671076	30.49334	51.151.229.66	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.682	\N	\N	\N	\N	f	\N
479736b9-b045-46bf-a8da-c5e15dbfa4da	DX渠江村6组一三桥9组229067	DX渠江村6组一三桥9组229067	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.665483	30.493606	51.151.229.67	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.684	\N	\N	\N	\N	f	\N
ef857124-49d4-4669-a7d2-dcbc2ed0c56e	DX港前大道4号路口229045	DX港前大道4号路口229045	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.694245	30.46925	51.151.229.45	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.685	\N	\N	\N	\N	f	\N
06d32f8f-d8c9-4817-8073-192b14df63e7	DX港前大道官盛大桥桥头229061	DX港前大道官盛大桥桥头229061	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.686718	30.463853	51.151.229.61	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.686	\N	\N	\N	\N	f	\N
5bb86305-4f81-41f3-9f71-0a65a58e594d	DX滨河路9号路口229043	DX滨河路9号路口229043	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.663009	30.481224	51.151.229.43	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.688	\N	\N	\N	\N	f	\N
76f49071-5ee4-4d9c-835a-47ca3682bbe8	DX滴水岩-三湾庙L205116	DX滴水岩-三湾庙L205116	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609999	30.441948	51.150.205.116	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.689	\N	\N	\N	\N	f	\N
ead5ec96-3a9b-43ec-8e44-e2d6cc9512d3	DX滴水岩-三湾庙R205117	DX滴水岩-三湾庙R205117	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609999	30.441939	51.150.205.117	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.69	\N	\N	\N	\N	f	\N
df633822-504a-42ab-a9b2-1d8e09fee4cf	DX滴水岩出城方向205236	DX滴水岩出城方向205236	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.615004	30.4386	51.150.205.236	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.692	\N	\N	\N	\N	f	\N
c322e47c-c031-4512-98d4-43d15f2ee6ba	DX滴水岩出城方向205237	DX滴水岩出城方向205237	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.614694	30.4388	51.150.205.237	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.694	\N	\N	\N	\N	f	\N
9b7cd4c5-a873-4cf6-9ef7-0eb5a5ef8721	DX火山大道入城方向205233	DX火山大道入城方向205233	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604086	30.471864	51.150.205.233	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.695	\N	\N	\N	\N	f	\N
b22ee79f-199f-4f87-baf8-9a334a3b2da7	DX火山大道出城方向205232	DX火山大道出城方向205232	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603475	30.471974	51.150.205.232	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.696	\N	\N	\N	\N	f	\N
5fb7c2d1-c86c-48c8-850b-88c81a2e282c	DX火山村入城方向205249	DX火山村入城方向205249	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592501	30.468375	51.150.205.249	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.698	\N	\N	\N	\N	f	\N
daccacbc-e1a6-4b03-a591-7cd4805c9a8e	DX火山村出城方向205248	DX火山村出城方向205248	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.592831	30.468955	51.150.205.248	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.699	\N	\N	\N	\N	f	\N
3bf5c071-e021-4cca-a8c1-a895e505e1fb	DX火车南站出站口202188	DX火车南站出站口202188	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59381	30.45172	51.150.202.188	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.701	\N	\N	\N	\N	f	\N
3f1fd3a7-46f5-47b2-b2d3-e3d2cb4fe3f7	DX火车站广场公交站202152	DX火车站广场公交站202152	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59495	30.45364	51.150.202.152	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.702	\N	\N	\N	\N	f	\N
e9c06bee-bd32-482b-a379-1741ae1bb1f4	DX火车站广场公交站202153	DX火车站广场公交站202153	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59493	30.45362	51.150.202.153	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.704	\N	\N	\N	\N	f	\N
11296085-b578-4cd5-a3d4-c7082bdd858c	DX物流大道临港大市场对面200104	DX物流大道临港大市场对面200104	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.578404	30.449251	51.150.200.104	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.705	\N	\N	\N	\N	f	\N
b20cb035-839c-4385-961a-369ccc96697b	DX物流大道侏罗纪旁201054	DX物流大道侏罗纪旁201054	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.585422	30.44304	51.150.201.54	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.706	\N	\N	\N	\N	f	\N
97c83505-5813-42e4-81c8-f6f297a0a73c	DX物流大道红星美凯龙对面200105	DX物流大道红星美凯龙对面200105	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.583602	30.445266	51.150.200.105	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.708	\N	\N	\N	\N	f	\N
f0e28527-aa32-43d4-9063-245c9b944e4a	DX猫儿沟与西溪首府T字路口207118	DX猫儿沟与西溪首府T字路口207118	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612986	30.463085	51.150.207.118	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.709	\N	\N	\N	\N	f	\N
d12a6390-0094-420b-b678-273293f73965	DX猫儿沟与西溪首府T字路口二207119	DX猫儿沟与西溪首府T字路口二207119	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612986	30.463085	51.150.207.119	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.712	\N	\N	\N	\N	f	\N
06674a08-f56e-49bb-92b9-c9440cf142f3	DX玉兔公园T字路口207122	DX玉兔公园T字路口207122	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.613503	30.450952	51.150.207.122	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.717	\N	\N	\N	\N	f	\N
a711b349-2ea8-47ef-9f63-683584389412	DX玉兔公园T字路口二207123	DX玉兔公园T字路口二207123	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.613503	30.450952	51.150.207.123	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.719	\N	\N	\N	\N	f	\N
b963f283-c0be-4b6b-9d27-fb6050ab1356	DX玉兔山公园中段L205080	DX玉兔山公园中段L205080	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617768	30.450404	51.150.205.80	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.721	\N	\N	\N	\N	f	\N
c0ec8a44-e1c6-45e3-b96f-1bcd6c2b0b2f	DX玉兔山公园中段R205080	DX玉兔山公园中段R205080	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617768	30.450404	51.150.205.80	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.725	\N	\N	\N	\N	f	\N
70d5ec9f-d7ad-4f19-8da6-b7205ae140d8	DX玉兔山公园中段右205009	DX玉兔山公园中段右205009	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617789	30.450424	51.150.205.9	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.727	\N	\N	\N	\N	f	\N
fdce389f-e828-4560-b602-fc3e8a9a7965	DX玉兔山公园中段右205010	DX玉兔山公园中段右205010	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617789	30.450454	51.150.205.10	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.729	\N	\N	\N	\N	f	\N
bba6af88-8dbe-4deb-b0a8-ecea6a1f8055	DX深广大道云谷外230109	DX深广大道云谷外230109	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.687552	30.464936	51.151.230.109	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.68	\N	\N	\N	\N	f	\N
65bfa628-b0e0-4120-a59e-42b5e6319795	DX玉兔山公园中段左205007	DX玉兔山公园中段左205007	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617779	30.450684	51.150.205.7	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.733	\N	\N	\N	\N	f	\N
e5ccd068-f917-4dc4-9690-2234aacb07bf	DX玉兔山公园中段左205008	DX玉兔山公园中段左205008	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617799	30.450694	51.150.205.8	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.735	\N	\N	\N	\N	f	\N
95235ce9-05bd-475d-b1c3-807273cde1d2	DX玉兔山公园中段左R205007	DX玉兔山公园中段左R205007	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617779	30.450684	51.150.205.7	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.738	\N	\N	\N	\N	f	\N
7387c0b8-03fe-489f-a13a-39873cff092f	DX玉兔山公园中段左R205008	DX玉兔山公园中段左R205008	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617799	30.450694	51.150.205.8	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.739	\N	\N	\N	\N	f	\N
7107e9fa-47f2-4421-8e48-a7754d5da3f9	DX玉兔美好家园门口207175	DX玉兔美好家园门口207175	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.613901	30.454133	51.150.207.175	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.741	\N	\N	\N	\N	f	\N
84786443-fd00-4a03-b65a-1218ae46c0af	DX玉兔美好家园门口二205109	DX玉兔美好家园门口二205109	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.613901	30.454133	51.150.205.109	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.742	\N	\N	\N	\N	f	\N
a6f2adac-888b-41ff-bb0f-9ac18e2cdf96	DX玖源化工230022	DX玖源化工230022	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.840935	30.498399	51.151.230.22	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.743	\N	\N	\N	\N	f	\N
b7801f54-ee41-417c-b997-7213bad5b5c6	DX玖源化工R230022	DX玖源化工R230022	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.840935	30.498399	51.151.230.22	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.745	\N	\N	\N	\N	f	\N
c88fda2f-94c3-4f41-b1c5-bcec0515c2be	DX白家桥街重向学校大门207114	DX白家桥街重向学校大门207114	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603763	30.46262	51.150.207.114	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.746	\N	\N	\N	\N	f	\N
e2a505da-8e5a-4e62-a294-144b3f7204ae	DX白家桥街重向学校大门二207115	DX白家桥街重向学校大门二207115	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603763	30.46262	51.150.207.115	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.747	\N	\N	\N	\N	f	\N
4a988150-d744-4ab4-9802-eb4d6ade5b58	DX省道304一双碑4组230044	DX省道304一双碑4组230044	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.731756	30.505064	51.151.230.44	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.749	\N	\N	\N	\N	f	\N
c7daa6f8-cf90-43c7-a289-68a21bd7d723	DX省道304一团柏村230043	DX省道304一团柏村230043	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.699519	30.503412	51.151.230.43	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.75	\N	\N	\N	\N	f	\N
6be66855-89f8-417a-b8b6-17e59d658cbf	DX省道304一园门村230042	DX省道304一园门村230042	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.685645	30.50218	51.151.230.42	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.751	\N	\N	\N	\N	f	\N
c1f1adc2-c24b-40a8-9270-38aae06acbd2	DX省道304一岩口村230039	DX省道304一岩口村230039	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.706836	30.504362	51.151.230.39	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.753	\N	\N	\N	\N	f	\N
f974f29d-915a-4812-bbeb-06bdba1f8a5c	DX省道304一科塔大道230198	DX省道304一科塔大道230198	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.840369	30.488321	51.151.230.198	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.754	\N	\N	\N	\N	f	\N
1fd450e0-423b-4df8-a45f-489a8b6579b7	DX省道304一科塔大道230199	DX省道304一科塔大道230199	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.840369	30.488321	51.151.230.199	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.756	\N	\N	\N	\N	f	\N
61f6c87f-ecf8-4dd5-98f7-f8b7418482bd	DX省道304小儿岩坡段229048	DX省道304小儿岩坡段229048	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.684466	30.500313	51.151.229.48	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.757	\N	\N	\N	\N	f	\N
95e24949-2dd3-4b78-97b0-c3c049207027	DX省道304平伙山庄外229051	DX省道304平伙山庄外229051	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.725731	30.50792	51.151.229.51	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.758	\N	\N	\N	\N	f	\N
4479d61c-13e9-4ff9-91bb-9a2e727d11c8	DX省道304护安信用社229050	DX省道304护安信用社229050	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.698309	30.504491	51.151.229.50	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.762	\N	\N	\N	\N	f	\N
6851176d-7516-46c7-849d-641032660c01	DX省道304护安小学230040	DX省道304护安小学230040	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.693578	30.504074	51.151.230.40	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.764	\N	\N	\N	\N	f	\N
a4b28209-47a7-4995-b21c-e432f3c478ba	DX省道304护安小学230041	DX省道304护安小学230041	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.693578	30.504074	51.151.230.41	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.766	\N	\N	\N	\N	f	\N
9ed8e61d-3b75-4d1a-97ff-80ea49b63b7b	DX省道304蚂蟥沟水库229052	DX省道304蚂蟥沟水库229052	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.726362	30.507769	51.151.229.52	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.767	\N	\N	\N	\N	f	\N
c7feb14d-22d1-4be5-bb67-919beb507abd	DX石乡凉水五队201041	DX石乡凉水五队201041	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624241	30.416132	51.150.201.41	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.768	\N	\N	\N	\N	f	\N
177d50ae-e590-420b-89dd-f422f1e3f4e8	DX石桥小学230145	DX石桥小学230145	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.673397	30.472018	51.151.230.145	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.77	\N	\N	\N	\N	f	\N
ef98f2e0-db65-49d6-910f-e8c9dfb0d922	DX石桥小学230146	DX石桥小学230146	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.673397	30.472018	51.151.230.146	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.771	\N	\N	\N	\N	f	\N
02e96335-1e07-4b47-908d-6094092af292	DX石滨路一中原路230134	DX石滨路一中原路230134	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668652	30.468734	51.151.230.134	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.773	\N	\N	\N	\N	f	\N
2a836e80-bcda-4b91-bb86-6fc85072df7e	DX石滨路一中原路230135	DX石滨路一中原路230135	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.668652	30.468734	51.151.230.135	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.774	\N	\N	\N	\N	f	\N
4a96afac-ee19-4859-90fd-a727e574cd23	DX石滨路一裕民路230132	DX石滨路一裕民路230132	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.671442	30.466862	51.151.230.132	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.776	\N	\N	\N	\N	f	\N
42ef2974-61e9-42d2-beaa-034ebcd07613	DX玉兔山公园中段右R205010	DX玉兔山公园中段右R205010	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617789	30.450454	51.150.205.10	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.731	\N	\N	\N	\N	f	\N
e2a4d95a-3b89-4ded-abe9-261129c0755c	DX碧水云天202135	DX碧水云天202135	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600052	30.450289	51.150.202.135	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.779	\N	\N	\N	\N	f	\N
92bd51f0-3bbb-4664-b382-6969683109cb	DX碧水云天R202135	DX碧水云天R202135	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600052	30.450289	51.150.202.135	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.78	\N	\N	\N	\N	f	\N
93ce9d1b-6ac6-4294-8ed4-aeebff975008	DX福源医院帝谷左205041	DX福源医院帝谷左205041	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59483	30.44093	51.150.205.41	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.781	\N	\N	\N	\N	f	\N
3f0909d7-4b18-4200-8c49-eac9b677f5bd	DX福源医院帝谷左R205041	DX福源医院帝谷左R205041	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59483	30.44093	51.150.205.41	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.783	\N	\N	\N	\N	f	\N
d702bf79-3643-4426-9ecd-211da052590b	DX科塔大道一东西干道230006	DX科塔大道一东西干道230006	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.847947	30.498657	51.151.230.6	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.784	\N	\N	\N	\N	f	\N
3af44d3e-5d3f-4e83-a8cc-8478de4ffe7f	DX科塔大道一东西干道230007	DX科塔大道一东西干道230007	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.847947	30.498657	51.151.230.7	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.786	\N	\N	\N	\N	f	\N
18dff5fc-53eb-4233-81f6-e3bd0e25fad5	DX科塔大道新桥政府230002	DX科塔大道新桥政府230002	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.84795	30.498659	51.151.230.2	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.787	\N	\N	\N	\N	f	\N
ef62cb8a-e595-4a0b-957b-fb90795d4579	DX科塔大道新桥政府230003	DX科塔大道新桥政府230003	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.84795	30.498659	51.151.230.3	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.788	\N	\N	\N	\N	f	\N
820e3c12-189b-44c9-a0f0-73a8384bb1c6	DX科塔大道铁路桥旁路口229053	DX科塔大道铁路桥旁路口229053	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.847933	30.498655	51.151.229.53	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.79	\N	\N	\N	\N	f	\N
0bf32d88-1a65-4b9b-9551-5a5f198ec4cb	DX科塔金属230024	DX科塔金属230024	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.846684	30.495106	51.151.230.24	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.791	\N	\N	\N	\N	f	\N
37552974-2856-444e-aaff-08b07e22a5d3	DX穿石乡凉水三队201042	DX穿石乡凉水三队201042	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.623105	30.420283	51.150.201.42	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.793	\N	\N	\N	\N	f	\N
fee10876-6c47-4479-9aae-919b9ffc698a	DX穿石乡凉水六队201039	DX穿石乡凉水六队201039	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624734	30.417359	51.150.201.39	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.794	\N	\N	\N	\N	f	\N
79ad7e01-97b4-472d-83bf-ef4153f0b57b	DX穿石乡政府斜对面201044	DX穿石乡政府斜对面201044	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.620866	30.422142	51.150.201.44	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.795	\N	\N	\N	\N	f	\N
03c8bf07-18e8-40f4-9252-e50ada9cb3b1	DX穿石乡畜牧兽医站门口201043	DX穿石乡畜牧兽医站门口201043	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.622635	30.421034	51.150.201.43	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.797	\N	\N	\N	\N	f	\N
90b93d2e-00aa-4cde-8e38-de72207f4d95	DX穿石乡社红七队201040	DX穿石乡社红七队201040	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.615623	30.395611	51.150.201.40	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.798	\N	\N	\N	\N	f	\N
4687531b-01bf-418b-897e-d2af84307b42	DX穿石乡青沙村一组201038	DX穿石乡青沙村一组201038	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.625509	30.41147	51.150.201.38	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.8	\N	\N	\N	\N	f	\N
0eb83fc4-77e3-4c50-90ea-4b4ae7ee7382	DX穿石新建小学201057	DX穿石新建小学201057	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.620861	30.418893	51.150.201.57	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.801	\N	\N	\N	\N	f	\N
b367d3bd-aa72-414a-b022-e8df808fd774	DX窑湾街公交站204116	DX窑湾街公交站204116	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624178	30.442217	51.150.204.116	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.802	\N	\N	\N	\N	f	\N
97a40f25-7d77-4d54-af10-79e8d840200d	DX窑湾街公交站204117	DX窑湾街公交站204117	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624178	30.442317	51.150.204.117	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.804	\N	\N	\N	\N	f	\N
8119efd9-6206-469a-af41-fa448fd485d5	DX窑湾街名源汽修路口204118	DX窑湾街名源汽修路口204118	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.622174	30.441993	51.150.204.118	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.805	\N	\N	\N	\N	f	\N
2934e186-e2ae-421e-bbcd-2e092320a025	DX窑湾街名源汽修路口R204118	DX窑湾街名源汽修路口R204118	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.622174	30.441993	51.150.204.118	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.807	\N	\N	\N	\N	f	\N
7a025668-77d4-48ae-a58b-1fa1cff30b52	DX窑湾街名源汽修路口二204119	DX窑湾街名源汽修路口二204119	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.622174	30.441993	51.150.204.119	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.808	\N	\N	\N	\N	f	\N
b9e0b034-8b45-4fbb-b524-6e1a2d9ef2fb	DX站前-广场东路205064	DX站前-广场东路205064	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605705	30.446308	51.150.205.64	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.809	\N	\N	\N	\N	f	\N
31bf8e96-2630-4e7d-9a3b-35cece2c9a0d	DX站前-广场东路L205061	DX站前-广场东路L205061	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59557	30.45252	51.150.205.61	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.811	\N	\N	\N	\N	f	\N
d73075f4-591a-42ba-81d9-e994795c578f	DX站前-广场东路R205062	DX站前-广场东路R205062	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59556	30.45253	51.150.205.62	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.812	\N	\N	\N	\N	f	\N
dbee73f7-6c3b-43fe-acae-5da5b9c675fd	DX站前-枣罗街206036	DX站前-枣罗街206036	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603063	30.444237	51.150.206.36	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.813	\N	\N	\N	\N	f	\N
ac0ea82f-1e6b-47c3-ae4e-cd0c89853f5f	DX站前-桃园路口205059	DX站前-桃园路口205059	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598261	30.448668	51.150.205.59	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.815	\N	\N	\N	\N	f	\N
4289416a-68c5-4ba0-86fd-98f9a20f1cce	DX站前-桃园路口R205060	DX站前-桃园路口R205060	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598251	30.448689	51.150.205.60	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.816	\N	\N	\N	\N	f	\N
de8138f6-8ab1-46ed-abb4-bd2c0ec0b736	DX石滨路公安分局大门外228002	DX石滨路公安分局大门外228002	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.670172	30.467077	51.151.228.2	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:39.777	\N	\N	\N	\N	f	\N
829ef83a-2c8d-43f7-97b9-7ac381880306	DX站前大道与木桥街路口3GD202214	DX站前大道与木桥街路口3GD202214	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59434	30.45178	51.150.202.214	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.819	\N	\N	\N	\N	f	\N
226848b2-c8a0-4e5a-bbc1-1f686d16e4bd	DX站前大道与枣罗街交叉口201075	DX站前大道与枣罗街交叉口201075	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.602987	30.444234	51.150.201.75	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.82	\N	\N	\N	\N	f	\N
05828153-3b27-4dc6-97ac-81458b1b08b4	DX站前大道东与蚕房湾街交叉201073	DX站前大道东与蚕房湾街交叉201073	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599194	30.446916	51.150.201.73	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.822	\N	\N	\N	\N	f	\N
c3782616-046a-4efe-9204-c4821e4a5d86	DX站前大道展览馆202149	DX站前大道展览馆202149	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598951	30.447038	51.150.202.149	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.823	\N	\N	\N	\N	f	\N
b34e05ff-b379-40ec-a6af-e88af214c05a	DX站前大道木桥街岔路口2GD202218	DX站前大道木桥街岔路口2GD202218	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59479	30.45132	51.150.202.218	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.824	\N	\N	\N	\N	f	\N
4a25786e-4141-4ec6-91f2-4b235163b529	DX站前广场匝道L206033	DX站前广场匝道L206033	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59611	30.449439	51.150.206.33	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.826	\N	\N	\N	\N	f	\N
d2200b51-8289-49fe-94cb-4ed1aeb2cbb1	DX站前广场匝道R206033	DX站前广场匝道R206033	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59611	30.449439	51.150.206.33	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.827	\N	\N	\N	\N	f	\N
954ff33f-cdc0-49ca-957a-29d1f7fd75cc	DX站前木桥-枣山左205037	DX站前木桥-枣山左205037	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59545	30.45255	51.150.205.37	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.829	\N	\N	\N	\N	f	\N
59220f4e-c1db-4a0e-b462-f19048cfbcea	DX站前木桥-枣山左R205037	DX站前木桥-枣山左R205037	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59545	30.45255	51.150.205.37	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.83	\N	\N	\N	\N	f	\N
1598c380-e597-4756-b206-5d1a6486a57b	DX站前木桥火车南右202163	DX站前木桥火车南右202163	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59444	30.45204	51.150.202.163	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.831	\N	\N	\N	\N	f	\N
e59cc387-e89b-45d5-b78e-c1cc32c0e93c	DX站前枣罗园区右202123	DX站前枣罗园区右202123	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601152	30.445757	51.150.202.123	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.833	\N	\N	\N	\N	f	\N
1bf5abe0-7e1b-4130-a795-378fdacce848	DX站前枣罗园区左202193	DX站前枣罗园区左202193	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601803	30.445347	51.150.202.193	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.834	\N	\N	\N	\N	f	\N
49200620-50f1-45d7-bd13-9b9ad952e518	DX站前枣罗园区左202199	DX站前枣罗园区左202199	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601803	30.445347	51.150.202.199	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.836	\N	\N	\N	\N	f	\N
c64032f0-956a-4482-baff-69335e513601	DX站前枣罗园区左R202199	DX站前枣罗园区左R202199	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601803	30.445347	51.150.202.199	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.837	\N	\N	\N	\N	f	\N
6262aa99-fb69-471e-847b-dc6c877636c9	DX站前枣罗迎宾左202150	DX站前枣罗迎宾左202150	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603233	30.444347	51.150.202.150	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.838	\N	\N	\N	\N	f	\N
6aa81726-5a84-4289-a750-5ac47b838ea8	DX站前桃园-枣山左205033	DX站前桃园-枣山左205033	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598241	30.448618	51.150.205.33	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.84	\N	\N	\N	\N	f	\N
4ff2b1fb-9fdb-4100-a9e2-f86848372cad	DX站前桃园-枣山左R205033	DX站前桃园-枣山左R205033	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598241	30.448618	51.150.205.33	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.841	\N	\N	\N	\N	f	\N
0230da3b-2b1c-4933-b5b2-6731012d400f	DX站前桃园广武左202097	DX站前桃园广武左202097	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598281	30.446838	51.150.202.97	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.842	\N	\N	\N	\N	f	\N
1a7b6f9e-3466-4bc2-9399-5626d9db9030	DX站前蚕房迎宾左200116	DX站前蚕房迎宾左200116	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599491	30.446938	51.150.200.116	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.844	\N	\N	\N	\N	f	\N
6e66a5db-ef0a-434a-bf09-8e920c339fef	DX站前西100米L205081	DX站前西100米L205081	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597341	30.448588	51.150.205.81	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.845	\N	\N	\N	\N	f	\N
693ba650-0bd1-4266-ae27-74f85dc60eef	DX站前西100米R205081	DX站前西100米R205081	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.597341	30.448588	51.150.205.81	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.847	\N	\N	\N	\N	f	\N
4bfbdae2-e5cd-4aeb-bf46-1a2329b05a98	DX站前西600米L205082	DX站前西600米L205082	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59528	30.450879	51.150.205.82	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.848	\N	\N	\N	\N	f	\N
431e09c5-d5b3-4b45-9f21-8f7921fa399d	DX站前西600米R205082	DX站前西600米R205082	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59528	30.450879	51.150.205.82	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.849	\N	\N	\N	\N	f	\N
7689d01c-d599-4471-a2f4-0ad40a559811	DX站前西段站台L206032	DX站前西段站台L206032	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59149	30.453812	51.150.206.32	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.851	\N	\N	\N	\N	f	\N
bc8374b5-14a8-4fbc-a8f1-33a8ed88977b	DX站前西段站台R206032	DX站前西段站台R206032	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59149	30.453812	51.150.206.32	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.852	\N	\N	\N	\N	f	\N
f3f0aeba-4f92-45c3-8131-ab6f1cfab88f	DX站前迎宾入城方向205239	DX站前迎宾入城方向205239	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605235	30.442517	51.150.205.239	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.854	\N	\N	\N	\N	f	\N
09ab1999-6015-4940-97a2-c1149eec063d	DX站前迎宾出城方向205238	DX站前迎宾出城方向205238	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605535	30.442087	51.150.205.238	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.855	\N	\N	\N	\N	f	\N
4d1fc09c-ec4b-442e-bd18-d69dbfc778bf	DX红庙高速出城方向205242	DX红庙高速出城方向205242	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.545244	30.481945	51.150.205.242	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.856	\N	\N	\N	\N	f	\N
10ae5288-21ec-44db-b7be-d94164eac451	DX站前大道与木桥街路口202217	DX站前大道与木桥街路口202217	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59499	30.45143	51.150.202.217	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.818	\N	\N	\N	\N	f	\N
af6fc496-f41d-40fb-83df-63c9dc2e1c67	DX红星美凯龙大门202078	DX红星美凯龙大门202078	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58421	30.444734	51.150.202.78	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.859	\N	\N	\N	\N	f	\N
c148fec4-c122-4bb7-a870-dfbfecf81dbc	DX红星美凯龙大门R202077	DX红星美凯龙大门R202077	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58422	30.444744	51.150.202.77	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.861	\N	\N	\N	\N	f	\N
5b6cf896-d244-4f2d-9e51-7a31b10fb207	DX红苹路与竹山巷交叉口207120	DX红苹路与竹山巷交叉口207120	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.618844	30.453928	51.150.207.120	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.862	\N	\N	\N	\N	f	\N
ac140de2-aa4e-4e53-9714-a0c430de5dd0	DX红苹路与竹山巷交叉口二207121	DX红苹路与竹山巷交叉口二207121	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.618844	30.453928	51.150.207.121	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.864	\N	\N	\N	\N	f	\N
48317266-dae7-44fc-b918-b08fe0ea193f	DX纪委-侏罗纪右L205086	DX纪委-侏罗纪右L205086	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58623	30.442692	51.150.205.86	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.865	\N	\N	\N	\N	f	\N
4f85046b-baaa-4183-8ab0-53456b4eae05	DX纪委-侏罗纪右R205086	DX纪委-侏罗纪右R205086	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58623	30.442692	51.150.205.86	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.867	\N	\N	\N	\N	f	\N
d8d16a43-ff93-4343-b7bd-93fa3c7bf162	DX老南站迎宾大道202170	DX老南站迎宾大道202170	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624378	30.45017	51.150.202.170	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.868	\N	\N	\N	\N	f	\N
43455842-f817-4fc1-bc69-1f34b8e79e28	DX老南站迎宾大道202171	DX老南站迎宾大道202171	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624378	30.45018	51.150.202.171	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.87	\N	\N	\N	\N	f	\N
17294845-3355-41bf-891e-5d448ca57279	DX老奎阁大桥桥头230077	DX老奎阁大桥桥头230077	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664739	30.486675	51.151.230.77	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.872	\N	\N	\N	\N	f	\N
72cdb199-df42-43e3-8e65-714efc2dcdd1	DX老奎阁大桥桥头230078	DX老奎阁大桥桥头230078	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.664739	30.486675	51.151.230.78	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.874	\N	\N	\N	\N	f	\N
8ae405df-c19a-48b7-9381-38518baa529d	DX胜利大道与凤凰大道交叉207171	DX胜利大道与凤凰大道交叉207171	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.647492	30.436756	51.150.207.171	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.875	\N	\N	\N	\N	f	\N
65a401db-a2e2-465a-b4ad-a7921d8138bb	DX胜利大道与凤凰大道交叉R207171	DX胜利大道与凤凰大道交叉R207171	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.647492	30.436756	51.150.207.171	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.877	\N	\N	\N	\N	f	\N
f3c6bb52-3d5c-4914-b29e-e434ddffe3f8	DX胜利大道与凤凰大道交叉口207170	DX胜利大道与凤凰大道交叉口207170	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.647492	30.436756	51.150.207.170	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.878	\N	\N	\N	\N	f	\N
273a0a86-ff60-4fe8-93a4-78195aff8a43	DX胜利大道与凤凰大道交叉口R207170	DX胜利大道与凤凰大道交叉口R207170	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.647492	30.436756	51.150.207.170	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.879	\N	\N	\N	\N	f	\N
192e1109-5fbe-4e5a-8090-d50e956e213c	DX荷花路火山幼儿园旁207116	DX荷花路火山幼儿园旁207116	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593042	30.462197	51.150.207.116	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.881	\N	\N	\N	\N	f	\N
7d10e288-a922-4177-8157-451b399352f2	DX荷花路火山幼儿园旁二207117	DX荷花路火山幼儿园旁二207117	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.593042	30.462197	51.150.207.117	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.882	\N	\N	\N	\N	f	\N
ace9ad7c-a2d9-4674-948e-4f4ed256bae1	DX蚕房湾-枣罗街206035	DX蚕房湾-枣罗街206035	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600312	30.446027	51.150.206.35	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.883	\N	\N	\N	\N	f	\N
c9085fbc-3699-4da2-a846-0bcc1ec91887	DX蚕房湾-桃园路205069	DX蚕房湾-桃园路205069	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599792	30.450429	51.150.205.69	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.885	\N	\N	\N	\N	f	\N
3f6ac3e0-ca44-4e7d-a4cd-4ec5d5586539	DX蚕房湾与三湾庙右侧指示牌200084	DX蚕房湾与三湾庙右侧指示牌200084	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600392	30.448208	51.150.200.84	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.886	\N	\N	\N	\N	f	\N
c7f9d791-7868-47e5-bd46-6dcbfda55e61	DX蚕房湾与三湾庙左侧指示牌200083	DX蚕房湾与三湾庙左侧指示牌200083	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600582	30.448398	51.150.200.83	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.889	\N	\N	\N	\N	f	\N
4bb4e6dd-ef4f-457e-843d-4daa4361c004	DX蚕房湾街三湾庙街岔路口201074	DX蚕房湾街三湾庙街岔路口201074	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.600317	30.448174	51.150.201.74	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.892	\N	\N	\N	\N	f	\N
59e00341-3bd5-4b17-8a2c-af0672193d91	DX蚕房湾街与枣山大道岔路口200082	DX蚕房湾街与枣山大道岔路口200082	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601473	30.449379	51.150.200.82	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.894	\N	\N	\N	\N	f	\N
4f479de6-aaf0-4381-9c1c-44986e3ce71a	DX蚕房湾街中迪斜对面201095	DX蚕房湾街中迪斜对面201095	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603135	30.451421	51.150.201.95	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.895	\N	\N	\N	\N	f	\N
e5075dea-916a-4f61-8434-c682a309c851	DX西溪首府一期大门口207101	DX西溪首府一期大门口207101	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.614025	30.465036	51.150.207.101	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.897	\N	\N	\N	\N	f	\N
e58ea850-9192-4def-bec6-bb5fbdb1ae30	DX诚信化工1号门230011	DX诚信化工1号门230011	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.850441	30.494823	51.151.230.11	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.898	\N	\N	\N	\N	f	\N
952dfabf-1464-4c05-bb8a-13328d06d57d	DX诚信化工4号门230012	DX诚信化工4号门230012	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.855962	30.492663	51.151.230.12	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.899	\N	\N	\N	\N	f	\N
9b8d849b-053c-4e50-96be-ff415562fddd	DX诚信嘉苑大门口230083	DX诚信嘉苑大门口230083	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.667844	30.470183	51.151.230.83	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.901	\N	\N	\N	\N	f	\N
bc4315b4-bfcc-4206-ac7b-cdf9dc902716	DX红星美凯龙大门202077	DX红星美凯龙大门202077	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58422	30.444744	51.150.202.77	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.858	\N	\N	\N	\N	f	\N
c9d6c92f-eea5-41d3-b30d-a2221f2ba360	DX賨城里二号桥桥头一202068	DX賨城里二号桥桥头一202068	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.616728	30.461499	51.150.202.68	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.904	\N	\N	\N	\N	f	\N
20bab33e-d6fa-4301-8af9-96d4ce6acf28	DX賨城里二号桥桥头二202070	DX賨城里二号桥桥头二202070	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.616728	30.461499	51.150.202.70	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.905	\N	\N	\N	\N	f	\N
0561981a-1810-4ca7-8598-f61f19a5865b	DX賨城里火山大桥下202073	DX賨城里火山大桥下202073	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617623	30.463592	51.150.202.73	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.906	\N	\N	\N	\N	f	\N
7062af28-efb5-4956-bf55-ae4d7b1d8118	DX賨城里火山大桥下二202082	DX賨城里火山大桥下二202082	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617623	30.463592	51.150.202.82	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.908	\N	\N	\N	\N	f	\N
7188b41a-81c3-45c2-b578-20eb6622931c	DX賨城里石牌旁一202081	DX賨城里石牌旁一202081	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.615304	30.4607	51.150.202.81	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.909	\N	\N	\N	\N	f	\N
65cb9928-cb9d-4521-a01b-aad44f24b9ec	DX賨城里石牌旁二202069	DX賨城里石牌旁二202069	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.615304	30.4607	51.150.202.69	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.911	\N	\N	\N	\N	f	\N
520f7244-879d-4991-88e2-9110185baec2	DX车管所十字路口202089	DX车管所十字路口202089	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.587449	30.43931	51.150.202.89	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.912	\N	\N	\N	\N	f	\N
0392abd4-6d0e-4264-af6a-d6a2f98fc61f	DX车管所十字路口202090	DX车管所十字路口202090	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.587299	30.43921	51.150.202.90	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.913	\N	\N	\N	\N	f	\N
07ba8a88-3d7a-4243-8e6a-57d18fa5b7c8	DX车管所十字路口202091	DX车管所十字路口202091	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.587989	30.43911	51.150.202.91	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.915	\N	\N	\N	\N	f	\N
af534eeb-5e75-417e-a25e-5ae14e999813	DX车管所十字路口202092	DX车管所十字路口202092	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.587959	30.43899	51.150.202.92	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.917	\N	\N	\N	\N	f	\N
d5e3e207-8c54-47e2-8743-eaade5e34b9f	DX车管所大门口202093	DX车管所大门口202093	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58529	30.437961	51.150.202.93	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.918	\N	\N	\N	\N	f	\N
0208dfd8-f19f-4bd8-978e-77431e0f0787	DX车管所大门口R202093	DX车管所大门口R202093	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58529	30.437961	51.150.202.93	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.92	\N	\N	\N	\N	f	\N
a5ab0537-09a0-4cc4-8d12-ecdd65fc6122	DX车管所大门右202095	DX车管所大门右202095	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58486	30.438052	51.150.202.95	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.921	\N	\N	\N	\N	f	\N
0a7b14b4-1b50-4397-a8d5-2d344941bde0	DX车管所大门右202096	DX车管所大门右202096	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58485	30.438052	51.150.202.96	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.922	\N	\N	\N	\N	f	\N
20cc8ca4-6436-4c38-ad1b-e6af59864096	DX迎宾-三湾庙206008	DX迎宾-三湾庙206008	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608457	30.442928	51.150.206.8	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.924	\N	\N	\N	\N	f	\N
bc14212f-4c6d-4ba2-8b0c-44e64d89a4c0	DX迎宾-三湾庙L205114	DX迎宾-三湾庙L205114	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607166	30.443419	51.150.205.114	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.925	\N	\N	\N	\N	f	\N
a4767a22-fc1d-4de6-9e63-01a81cbcb83f	DX迎宾-三湾庙R205115	DX迎宾-三湾庙R205115	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607166	30.443398	51.150.205.115	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.926	\N	\N	\N	\N	f	\N
66851d61-bc01-4bab-b3b3-d9f9e0e7673d	DX迎宾-广南路206002	DX迎宾-广南路206002	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.612942	30.448171	51.150.206.2	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.928	\N	\N	\N	\N	f	\N
5216dae1-cceb-422a-a695-631f0258dd22	DX迎宾-枣山大道206009	DX迎宾-枣山大道206009	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609539	30.444228	51.150.206.9	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.929	\N	\N	\N	\N	f	\N
b0a79f6c-0055-47bc-af4b-2c7834639ba0	DX迎宾-站前L206007	DX迎宾-站前L206007	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606856	30.441207	51.150.206.7	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.93	\N	\N	\N	\N	f	\N
22dfb1c3-8fa0-453d-b7ce-4b695504d61f	DX迎宾-站前R206007	DX迎宾-站前R206007	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606856	30.441207	51.150.206.7	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.932	\N	\N	\N	\N	f	\N
ee23f284-d324-4899-95cf-13dd578b2d16	DX迎宾-紫薇山庄206003	DX迎宾-紫薇山庄206003	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.615425	30.449883	51.150.206.3	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.933	\N	\N	\N	\N	f	\N
82ce1cb0-aab5-4ada-bb10-12e9bf560ffe	DX迎宾上甲山水206005	DX迎宾上甲山水206005	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624799	30.45015	51.150.206.5	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.935	\N	\N	\N	\N	f	\N
c880a464-19e0-460a-9e82-1dae5de0edfc	DX迎宾大道万品2020120	DX迎宾大道万品2020120	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607657	30.442107	51.150.202.120	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.936	\N	\N	\N	\N	f	\N
30677394-023d-4286-af4f-653677758cc5	DX迎宾大道与广南东路交叉口203023	DX迎宾大道与广南东路交叉口203023	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.546094	30.482698	51.150.203.23	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.937	\N	\N	\N	\N	f	\N
07d8ea07-8799-42ce-a87e-35890d0dabff	DX迎宾大道与广武路交叉口旁右202072	DX迎宾大道与广武路交叉口旁右202072	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606086	30.44087	51.150.202.72	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.939	\N	\N	\N	\N	f	\N
6c0ff6f7-f70f-4010-aeb1-0498f953cda4	DX迎宾大道与广武路交叉口旁左202071	DX迎宾大道与广武路交叉口旁左202071	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606086	30.44087	51.150.202.71	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.94	\N	\N	\N	\N	f	\N
bd4f0a21-39fc-490b-b542-9b76242ecaba	DX迎宾大道世纪之星斑马线202125	DX迎宾大道世纪之星斑马线202125	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.605525	30.446708	51.150.202.125	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.942	\N	\N	\N	\N	f	\N
b86d534b-275a-48fe-8aa6-9bada8ab0bff	DX賨城里一号桥桥头二202076	DX賨城里一号桥桥头二202076	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617517	30.45922	51.150.202.76	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.902	\N	\N	\N	\N	f	\N
f88dc97f-8224-4a87-a4cb-65eaf3957c20	DX迎宾大道公交站R202168	DX迎宾大道公交站R202168	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.622025	30.450417	51.150.202.168	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.945	\N	\N	\N	\N	f	\N
04e7d96b-1f10-4c6c-9f20-afaa296193e6	DX迎宾大道卡口下面201070	DX迎宾大道卡口下面201070	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.620506	30.450541	51.150.201.70	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.946	\N	\N	\N	\N	f	\N
0ad76315-cc05-46b5-a765-96f1e856e505	DX迎宾大道广三中206010	DX迎宾大道广三中206010	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61069	30.446279	51.150.206.10	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.947	\N	\N	\N	\N	f	\N
445e1233-c86a-4856-8155-eed12b32d432	DX迎宾大道广三中斑马线对面左一202075	DX迎宾大道广三中斑马线对面左一202075	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.610265	30.445684	51.150.202.75	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.949	\N	\N	\N	\N	f	\N
cac530d4-d9f4-4d16-a7e6-a160dbc81347	DX迎宾大道广三中斑马线对面左二202126	DX迎宾大道广三中斑马线对面左二202126	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.610772	30.445709	51.150.202.126	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.95	\N	\N	\N	\N	f	\N
104fcc71-6139-47e8-9207-ec7270293c88	DX迎宾大道弯道处L206006	DX迎宾大道弯道处L206006	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.616667	30.450554	51.150.206.6	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.952	\N	\N	\N	\N	f	\N
415a48e5-e212-48b3-ad9c-39f51bad3225	DX迎宾大道弯道处R206006	DX迎宾大道弯道处R206006	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.616667	30.450554	51.150.206.6	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.953	\N	\N	\N	\N	f	\N
796dff93-9c1f-432b-9057-5a44d962e7f6	DX迎宾枣山-三中右205131	DX迎宾枣山-三中右205131	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609859	30.444649	51.150.205.131	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.955	\N	\N	\N	\N	f	\N
bf34623f-5865-45e8-b795-8558cb55a846	DX迎宾枣山-三中右R205131	DX迎宾枣山-三中右R205131	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609859	30.444649	51.150.205.131	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.956	\N	\N	\N	\N	f	\N
24fa051b-4ccd-45e3-ac66-1bfb84eb5c85	DX迎宾枣山-南左205019	DX迎宾枣山-南左205019	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608598	30.443278	51.150.205.19	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.957	\N	\N	\N	\N	f	\N
66c4142f-be87-4e8e-8517-f2e5f0fcef8a	DX迎宾枣山-南左205020	DX迎宾枣山-南左205020	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608608	30.443279	51.150.205.20	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.959	\N	\N	\N	\N	f	\N
260a6e13-2fc0-4242-80c0-ed425225f638	DX迎宾枣山-南左R205019	DX迎宾枣山-南左R205019	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608598	30.443278	51.150.205.19	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.96	\N	\N	\N	\N	f	\N
bf6dd323-e292-4860-a106-a242f8349057	DX迎宾枣山-南左R205020	DX迎宾枣山-南左R205020	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608608	30.443279	51.150.205.20	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.961	\N	\N	\N	\N	f	\N
4a0ab3f5-776c-41bc-b2fe-1ba77acd2b9b	DX迎宾枣山大三中左202116	DX迎宾枣山大三中左202116	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.609529	30.444849	51.150.202.116	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.963	\N	\N	\N	\N	f	\N
2380d13d-7c80-48f5-8df3-e0fcf5085f55	DX迎宾枣山广安南右202117	DX迎宾枣山广安南右202117	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608367	30.443418	51.150.202.117	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.964	\N	\N	\N	\N	f	\N
5559f18c-3a3e-48e7-bc54-8e3cef29f2c1	DX迎宾枣山广安南右202118	DX迎宾枣山广安南右202118	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.608247	30.443648	51.150.202.118	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.965	\N	\N	\N	\N	f	\N
034fde3d-3229-4dd0-9e82-621c85abf2a7	DX迎宾站前-三中左205023	DX迎宾站前-三中左205023	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607456	30.442227	51.150.205.23	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.967	\N	\N	\N	\N	f	\N
ddcbc16a-223b-4ff2-b539-8bd3c156121a	DX迎宾站前-三中左205024	DX迎宾站前-三中左205024	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607426	30.442217	51.150.205.24	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.968	\N	\N	\N	\N	f	\N
3e98886e-0809-4bae-be4e-c34f95c8edbd	DX迎宾站前-三中左R205023	DX迎宾站前-三中左R205023	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607456	30.442227	51.150.205.23	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.969	\N	\N	\N	\N	f	\N
2e7ba13d-cf01-44ac-8296-ee689c701b1b	DX迎宾站前-三中左R205024	DX迎宾站前-三中左R205024	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607426	30.442217	51.150.205.24	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.971	\N	\N	\N	\N	f	\N
b1fbe147-334f-44d6-8e68-076c70d176f0	DX迎宾站前-南站右205022	DX迎宾站前-南站右205022	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606215	30.441707	51.150.205.22	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.972	\N	\N	\N	\N	f	\N
2974327e-f50c-4c85-9be1-c5973f3a5918	DX迎宾站前-南站右R205022	DX迎宾站前-南站右R205022	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606215	30.441707	51.150.205.22	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.974	\N	\N	\N	\N	f	\N
73133165-fe2e-4403-b77e-dc68980cb478	DX迎宾站前-南站左205021	DX迎宾站前-南站左205021	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606045	30.441587	51.150.205.21	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.975	\N	\N	\N	\N	f	\N
0603da26-c886-4850-8b0f-7af5bb3ffd68	DX迎宾站前-南站左R205021	DX迎宾站前-南站左R205021	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.606045	30.441587	51.150.205.21	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.976	\N	\N	\N	\N	f	\N
5bf7256c-54d9-48fa-80f7-d815a3269756	DX迎宾路广高新城大门右侧200078	DX迎宾路广高新城大门右侧200078	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61114	30.44592	51.150.200.78	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.978	\N	\N	\N	\N	f	\N
79a6c853-2613-433b-b690-b3a50b4845a9	DX迎宾路广高新城大门左后侧200079	DX迎宾路广高新城大门左后侧200079	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.61264	30.445532	51.150.200.79	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.979	\N	\N	\N	\N	f	\N
caf78474-50f3-4eae-9650-d8ccbd4cd807	DX通捷汽修202198	DX通捷汽修202198	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598421	30.450659	51.150.202.198	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.981	\N	\N	\N	\N	f	\N
634a6080-ce6c-4e15-a0a2-e0bc79466cb5	DX迎宾大道公交站202169	DX迎宾大道公交站202169	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.622025	30.450417	51.150.202.169	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:39.943	\N	\N	\N	\N	f	\N
768bb89f-af6a-4414-a117-bcb7e2fd7042	DX长乐街-消防队左205005	DX长乐街-消防队左205005	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624288	30.449809	51.150.205.5	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.991	\N	\N	\N	\N	f	\N
c6580fb7-f765-44f1-b991-231a4c91d902	DX长乐街-消防队左205006	DX长乐街-消防队左205006	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624298	30.449819	51.150.205.6	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.992	\N	\N	\N	\N	f	\N
158179d2-bc64-41bc-bf53-a2bb1ada12b3	DX长乐街-消防队左R205005	DX长乐街-消防队左R205005	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624288	30.449809	51.150.205.5	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.994	\N	\N	\N	\N	f	\N
d7157eea-359d-4dfc-9177-5186b0b9ab0f	DX长乐街-消防队左R205006	DX长乐街-消防队左R205006	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624298	30.449819	51.150.205.6	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.996	\N	\N	\N	\N	f	\N
fa2966ee-ee4a-44ef-b1f3-be1e4faee1bb	DX长乐街-马石梯街204101	DX长乐街-马石梯街204101	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.62532	30.44837	51.150.204.101	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.997	\N	\N	\N	\N	f	\N
658c7134-e939-47de-982d-5a32b1c35f7d	DX长乐街124号204120	DX长乐街124号204120	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.6252	30.44778	51.150.204.120	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.998	\N	\N	\N	\N	f	\N
6d288725-2b41-49b5-8a9b-9d66f8775627	DX长乐街248号204103	DX长乐街248号204103	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624689	30.445179	51.150.204.103	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40	\N	\N	\N	\N	f	\N
81cace3a-1d0c-4335-8127-499d6ca890e8	DX长乐街248号204104	DX长乐街248号204104	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624709	30.445169	51.150.204.104	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.001	\N	\N	\N	\N	f	\N
747ea4af-3a06-407e-99ee-581a9d7e3956	DX长乐街42号204121	DX长乐街42号204121	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.62551	30.44923	51.150.204.121	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.003	\N	\N	\N	\N	f	\N
ac1d9fe5-acd7-42c9-b83a-450f942204ce	DX长乐街72号202005	DX长乐街72号202005	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.62538	30.44855	51.150.202.5	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.004	\N	\N	\N	\N	f	\N
e5186564-86d7-4ded-97fe-c4b7c01419bb	DX长乐街五福学校对面电警上207185	DX长乐街五福学校对面电警上207185	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.62542	30.447065	51.150.207.185	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.005	\N	\N	\N	\N	f	\N
b15fbdc5-b4fe-48ca-8d36-a2b7c7cf1c6c	DX长乐街方向205004	DX长乐街方向205004	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.62547	30.44971	51.150.205.4	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.007	\N	\N	\N	\N	f	\N
9d979412-9e4d-48f5-8771-41af9248aa0d	DX长乐街方向R205004	DX长乐街方向R205004	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.62547	30.44971	51.150.205.4	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.008	\N	\N	\N	\N	f	\N
4d28d3a0-f466-47f7-a5af-b9f1a2cb4490	DX雍景府北门旁207110	DX雍景府北门旁207110	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601985	30.45835	51.150.207.110	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.009	\N	\N	\N	\N	f	\N
925169f8-8dda-430c-88c7-93cc3db3c583	DX雍景府北门旁二207111	DX雍景府北门旁二207111	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601985	30.45835	51.150.207.111	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.011	\N	\N	\N	\N	f	\N
ad19d1eb-4674-4fdd-b552-e03c790a2352	DX雍景府旁T字路口207112	DX雍景府旁T字路口207112	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604702	30.458799	51.150.207.112	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.012	\N	\N	\N	\N	f	\N
ae4f0f82-9d02-4ad2-b30a-8698c67b987b	DX雍景府旁T字路口二207113	DX雍景府旁T字路口二207113	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604702	30.458799	51.150.207.113	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.013	\N	\N	\N	\N	f	\N
da94d0c0-9558-4052-8bfa-01e7f03b0757	DX青杠街一碗水路口230084	DX青杠街一碗水路口230084	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.667498	30.470237	51.151.230.84	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.015	\N	\N	\N	\N	f	\N
1070e12c-2e31-4555-bc81-31079f3b9307	DX鞍山小学正大门201063	DX鞍山小学正大门201063	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58194	30.417442	51.150.201.63	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.016	\N	\N	\N	\N	f	\N
ad39190e-ab00-4d1b-b9b1-9f5e2a2ab89b	DX黎明大道与天成东街交叉口207103	DX黎明大道与天成东街交叉口207103	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.581623	30.453229	51.150.207.103	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.017	\N	\N	\N	\N	f	\N
6e8683ec-4079-47ef-b12b-0cc9f2f1afdd	DX黎明大道与建明中路路口207141	DX黎明大道与建明中路路口207141	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.582956	30.454877	51.150.207.141	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.019	\N	\N	\N	\N	f	\N
c3440bc0-628d-4d72-9d25-0a63999ef6b9	DX黎明大道与建明中路路口二201090	DX黎明大道与建明中路路口二201090	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.582956	30.454877	51.150.201.90	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.02	\N	\N	\N	\N	f	\N
55f85825-58f1-4295-a44c-23985a258de0	DX黎明大道福达冷链公司对面201051	DX黎明大道福达冷链公司对面201051	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.581557	30.453376	51.150.201.51	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.021	\N	\N	\N	\N	f	\N
6f381b02-3fdc-426f-98be-a3f948c5aa2f	DX龙井路卡口球机东点228236	DX龙井路卡口球机东点228236	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.883679	30.518574	51.151.228.236	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.023	\N	\N	\N	\N	f	\N
6192697d-f5d4-4c49-b4f4-f8cad71aae55	DX龙井路路段东向西228235	DX龙井路路段东向西228235	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.883679	30.518574	51.151.228.235	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.024	\N	\N	\N	\N	f	\N
7410808e-3195-478d-b516-1248202463a3	DX三湾庙枣罗站前右202061	DX三湾庙枣罗站前右202061	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.603504	30.445047	51.150.202.61	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:39.983	\N	\N	\N	\N	f	\N
adcc009d-75d6-48cb-bdfe-f6b7cd1b2e25	DX临港大市场一区广场左侧200106	DX临港大市场一区广场左侧200106	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.581663	30.452449	51.150.200.106	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:39.986	\N	\N	\N	\N	f	\N
4f885d3b-b86e-4449-b5ef-b60935b9f888	DX公交总站公交站202185	DX公交总站公交站202185	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596911	30.448689	51.150.202.185	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.892	2026-04-21 06:16:39.988	\N	\N	\N	\N	f	\N
fa62c4e7-0c16-49f2-9371-4ba90f3d0e98	DX金海岸小区R206004	DX金海岸小区R206004	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624659	30.44995	51.150.206.4	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:39.989	\N	\N	\N	\N	f	\N
a101d535-2d8b-45f1-bf86-c72e56b22394	DX华油路消防大队230004	DX华油路消防大队230004	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.848571	30.487568	51.151.230.4	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:40.026	\N	\N	\N	\N	f	\N
caa12abb-9e3d-4d42-b153-1b3a01a68cb0	DX华美立家大门右202044	DX华美立家大门右202044	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.601282	30.440266	51.150.202.44	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:40.027	\N	\N	\N	\N	f	\N
1a7a2f55-1814-413c-ae3f-1b18c5f0f213	DX南出口小城镇左R205029	DX南出口小城镇左R205029	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607006	30.440027	51.150.205.29	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:40.028	\N	\N	\N	\N	f	\N
e2fa846c-8573-4157-ad6d-443c477d1768	DX南站出租车等候区202191	DX南站出租车等候区202191	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59398	30.45205	51.150.202.191	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:40.03	\N	\N	\N	\N	f	\N
5fec2229-6f5c-4e03-8003-6ab5134c1c0d	DX天网农贸市场外侧过道200074	DX天网农贸市场外侧过道200074	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.607717	30.450159	51.150.200.74	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.912	2026-04-21 06:16:40.031	\N	\N	\N	\N	f	\N
9d38ba14-bee1-46ce-a711-d475997a5e25	DX奎阁大道一云谷路230111	DX奎阁大道一云谷路230111	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.682329	30.464093	51.151.230.111	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:40.033	\N	\N	\N	\N	f	\N
ceb96ae5-0ce1-4037-96ef-42752177b2fb	DX小平大道重向学校公交站旁R207139	DX小平大道重向学校公交站旁R207139	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599403	30.460631	51.150.207.139	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:40.034	\N	\N	\N	\N	f	\N
a86cfb27-a2d0-4252-b7c9-3de98b0c4ee0	DX市纪委大门左R205085	DX市纪委大门左R205085	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.58507	30.443263	51.150.205.85	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.93	2026-04-21 06:16:40.036	\N	\N	\N	\N	f	\N
2824a50a-cf53-4eaf-bc97-761ad186415f	DX广安光正实验学校大门右侧205251	DX广安光正实验学校大门右侧205251	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.5938	30.457362	51.150.205.251	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:40.037	\N	\N	\N	\N	f	\N
9f8270d5-d81c-49f5-932f-203324a05827	DX广安南站入口左205027	DX广安南站入口左205027	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59251	30.452031	51.150.205.27	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:40.039	\N	\N	\N	\N	f	\N
28b0acb8-55d9-4ad2-a2b9-0127d9b982e0	DX广武路下段加油站旁二203021	DX广武路下段加油站旁二203021	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.541547	30.480496	51.150.203.21	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:40.04	\N	\N	\N	\N	f	\N
83e82cec-371a-46c3-9c35-154f00873ab9	DX广福医院车管所左202051	DX广福医院车管所左202051	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.594049	30.441268	51.150.202.51	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.947	2026-04-21 06:16:40.041	\N	\N	\N	\N	f	\N
f3d600df-df54-416d-9005-bdddb6a314af	DX广高桃园枣山左202100	DX广高桃园枣山左202100	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599092	30.45395	51.150.202.100	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:40.043	\N	\N	\N	\N	f	\N
c3b7b720-fbb6-48a4-b684-8be3b7d7fced	DX广高路与荷花街路口204114	DX广高路与荷花街路口204114	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.591721	30.458756	51.150.204.114	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:40.044	\N	\N	\N	\N	f	\N
57b64d42-7386-4178-a27e-3ebf5a4ed106	DX文化街右侧202107	DX文化街右侧202107	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.610309	30.44779	51.150.202.107	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:40.045	\N	\N	\N	\N	f	\N
6213def4-365a-4c93-aa65-0f4f538e8e09	DX朝阳大道一奎阁大道230069	DX朝阳大道一奎阁大道230069	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.665622	30.474734	51.151.230.69	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:40.047	\N	\N	\N	\N	f	\N
f694f324-6640-4fdc-aed2-b02a68b95b61	DX枣山-木桥街AL205076	DX枣山-木桥街AL205076	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.59553	30.45318	51.150.205.76	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.962	2026-04-21 06:16:40.048	\N	\N	\N	\N	f	\N
e96fe31a-7fb3-4d74-9364-68fe48283ec2	DX枣山桃园-广高右205031	DX枣山桃园-广高右205031	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.598851	30.451979	51.150.205.31	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:40.05	\N	\N	\N	\N	f	\N
bc9ea2a0-932b-4930-82d2-d63c24c5238f	DX枣罗街-迎宾206037	DX枣罗街-迎宾206037	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.604514	30.443067	51.150.206.37	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:40.052	\N	\N	\N	\N	f	\N
84649571-54db-421a-8371-71f85a3ba228	DX汽车站地下通道202181	DX汽车站地下通道202181	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.596591	30.450409	51.150.202.181	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.978	2026-04-21 06:16:40.053	\N	\N	\N	\N	f	\N
cecd3a12-6979-48be-98b3-8e48e8af6d16	DX深广大道一超聚电池230108	DX深广大道一超聚电池230108	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.672181	30.480675	51.151.230.108	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:40.055	\N	\N	\N	\N	f	\N
20b03054-c4f7-45f0-a045-eb4af6fd0f5e	DX玉兔山公园中段右R205009	DX玉兔山公园中段右R205009	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617789	30.450424	51.150.205.9	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:40.056	\N	\N	\N	\N	f	\N
20359fb0-ede4-413b-86a1-504004389a6b	DX石滨路一裕民路230133	DX石滨路一裕民路230133	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.671442	30.466862	51.151.230.133	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:44.997	2026-04-21 06:16:40.058	\N	\N	\N	\N	f	\N
41a2ab0d-cf7c-4b27-b3ea-b5032be8adf7	DX站前-蚕房湾206034	DX站前-蚕房湾206034	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.599141	30.446778	51.150.206.34	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:40.059	\N	\N	\N	\N	f	\N
69340ffb-bdd2-44f7-8144-145d3bd7c6ca	DX红庙高速出城方向205243	DX红庙高速出城方向205243	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.545513	30.482065	51.150.205.243	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:40.06	\N	\N	\N	\N	f	\N
b450aa82-1279-488e-89b2-7c78c427adf6	DX賨城里一号桥桥头202074	DX賨城里一号桥桥头202074	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.617517	30.45922	51.150.202.74	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:40.062	\N	\N	\N	\N	f	\N
b4e5bc24-bdd1-4291-974d-6a2c050f4599	DX迎宾大道公交站202168	DX迎宾大道公交站202168	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.622025	30.450417	51.150.202.168	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:40.063	\N	\N	\N	\N	f	\N
9cb16def-09c5-4c6d-8b15-a0949f0b49b9	DX迎宾大道广三中斑马线对面右202157	DX迎宾大道广三中斑马线对面右202157	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.610627	30.445383	51.150.202.157	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.012	2026-04-21 06:16:40.065	\N	\N	\N	\N	f	\N
5587cd97-dc01-4dd5-af80-df49da20125e	DX金海岸小区L206004	DX金海岸小区L206004	天网维护	49658ff7-4750-4e61-82ed-107a3d1c2452	经开区	106.624659	30.44995	51.150.206.4	ONLINE	\N	\N	\N	\N	\N	2026-04-21 06:06:45.025	2026-04-21 06:16:40.066	\N	\N	\N	\N	f	\N
ab992e36-ceb8-4f92-9e1d-e94be1fef7b4	YC2025-0146	九龙街道花田与丝绸路十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.465289	30.52706	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.546	2026-04-21 06:42:42.546	\N	\N	\N	\N	f	\N
6b4d3d1e-7137-4c73-8542-2b9a5aa42ad0	九龙街道花田路与建设路十字路口南侧以西	九龙街道花田路与建设路十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.466244	30.533426	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.311	2026-04-21 06:40:56.311	\N	\N	\N	\N	f	\N
4e80048c-015f-4581-8403-23905d7b5210	九龙街道花田路与建设路十字路口南侧以东	九龙街道花田路与建设路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.466475	30.53365	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.314	2026-04-21 06:40:56.314	\N	\N	\N	\N	f	\N
c6a2104e-886b-47d6-b669-e84c637b1302	九龙街道建设路与花田路十字路口东侧以南	九龙街道建设路与花田路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.466971	30.533787	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/3m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.316	2026-04-21 06:40:56.316	\N	\N	\N	\N	f	\N
f30f4ee8-0f83-4176-b54d-cedd0fa40431	九龙街道建设路与花田路十字路口西侧以南	九龙街道建设路与花田路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.46608	30.533901	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.318	2026-04-21 06:40:56.318	\N	\N	\N	\N	f	\N
b37ac855-37e3-415e-8bc7-1791b345f040	九龙街道建设路与花田路十字路口东侧以北	九龙街道建设路与花田路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.466756	30.533965	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/3m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.32	2026-04-21 06:40:56.32	\N	\N	\N	\N	f	\N
caa0f9d7-16ce-4efa-9da7-2a8606fb3f3e	九龙街道广岳大道一段法院车站旁	九龙街道广岳大道一段法院车站旁	2025天网新建	cat-yuechi-2025	岳池县	106.459079	30.532285	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:0.8/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.322	2026-04-21 06:40:56.322	\N	\N	\N	\N	f	\N
27fb6d6d-8ef5-4656-bf2f-79b24a04e0b7	九龙街道广岳大道-成果路路口西侧以南	九龙街道广岳大道-成果路路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.459274	30.531939	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:1/1m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.323	2026-04-21 06:40:56.323	\N	\N	\N	\N	f	\N
ae5477c0-2091-4b37-b5e2-8f5eb2040d4a	九龙街道广岳大道-成果路路口北侧以西	九龙街道广岳大道-成果路路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.460073	30.532643	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:40:56.325	2026-04-21 06:40:56.325	\N	\N	\N	\N	f	\N
4bfaf6ea-90ea-49d7-9b5d-48009120408d	九龙街道广岳大道与成果路十字路口东侧以南	九龙街道广岳大道与成果路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.460462	30.531806	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:0.9/1m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.327	2026-04-21 06:40:56.327	\N	\N	\N	\N	f	\N
3131525a-f2d8-48eb-b253-2139e5424ecc	九龙街道广岳大道-成果路路口东侧以北	九龙街道广岳大道-成果路路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.460521	30.532119	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:0.8/1.1m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.328	2026-04-21 06:40:56.328	\N	\N	\N	\N	f	\N
1073940d-ed9a-4474-8729-3980c544285d	九龙街道大西街东一段号	九龙街道大西街东一段号	2025天网新建	cat-yuechi-2025	岳池县	106.460555	30.532337	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:3/3m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.33	2026-04-21 06:40:56.33	\N	\N	\N	\N	f	\N
711401f6-48b2-4098-96c5-3dde5945d244	九龙街道大西街东一段号前人行道	九龙街道大西街东一段号前人行道	2025天网新建	cat-yuechi-2025	岳池县	106.460445	30.531778	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:40:56.332	2026-04-21 06:40:56.332	\N	\N	\N	\N	f	\N
fdf844da-8dec-4de2-995f-0b8c41f4c08c	九龙街道成果路-广岳大道路口北侧以东	九龙街道成果路-广岳大道路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.460216	30.532952	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.333	2026-04-21 06:40:56.333	\N	\N	\N	\N	f	\N
7bf2ebab-f61c-41e4-97cb-e2c5f832b000	九龙街道成果街号大门旁枪	九龙街道成果街号大门旁枪	2025天网新建	cat-yuechi-2025	岳池县	106.460364	30.534005	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.335	2026-04-21 06:40:56.335	\N	\N	\N	\N	f	\N
a441e4a4-7773-49c7-a7c5-2772eb1b5e76	九龙街道银城东路与广岳大道十字路口北侧以西	九龙街道银城东路与广岳大道十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.4629	30.532546	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:40:56.336	2026-04-21 06:40:56.336	\N	\N	\N	\N	f	\N
501dded7-e179-4113-9489-17942a813385	九龙街道银城东路与广岳大道十字路口南侧以东	九龙街道银城东路与广岳大道十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.462925	30.531229	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:40:56.338	2026-04-21 06:40:56.338	\N	\N	\N	\N	f	\N
4a8b1f94-2c2f-4db2-94b3-ef71001b65be	九龙街道银城东路与广岳大道十字路口北侧以东	九龙街道银城东路与广岳大道十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.463135	30.532326	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:2/4m | 法兰:180° | 箱子:正面	2026-04-21 06:40:56.34	2026-04-21 06:40:56.34	\N	\N	\N	\N	f	\N
481493b8-77f7-4160-9f10-f1196b6429f0	九龙街道广岳大道与银城东路十字路口东侧以南	九龙街道广岳大道与银城东路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.463682	30.531407	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1	2026-04-21 06:40:56.341	2026-04-21 06:40:56.341	\N	\N	\N	\N	f	\N
1e8fcd0f-5e6c-4292-88e1-a99a4178c562	九龙街道广岳大道与银城东路十字路口东侧以北	九龙街道广岳大道与银城东路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.463758	30.531731	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:40:56.342	2026-04-21 06:40:56.342	\N	\N	\N	\N	f	\N
a1062c60-5edb-461a-baa7-25e312abadd8	YC2025-0001	九龙街道花田路与建设路十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.466244	30.533426	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.336	2026-04-21 06:42:42.336	\N	\N	\N	\N	f	\N
d08400a9-8d4a-4598-a14e-0e2609839bde	YC2025-0002	九龙街道花田路与建设路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.466475	30.53365	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.339	2026-04-21 06:42:42.339	\N	\N	\N	\N	f	\N
d2565539-6730-457b-a068-66f92c646f2c	YC2025-0003	九龙街道建设路与花田路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.466971	30.533787	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.341	2026-04-21 06:42:42.341	\N	\N	\N	\N	f	\N
e6ba9e8e-8cae-4ac8-b500-3acb87d0191e	YC2025-0004	九龙街道建设路与花田路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.46608	30.533901	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.343	2026-04-21 06:42:42.343	\N	\N	\N	\N	f	\N
fe808ce4-2a83-45f4-9c17-d7164e17d7bb	YC2025-0005	九龙街道建设路与花田路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.466756	30.533965	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.344	2026-04-21 06:42:42.344	\N	\N	\N	\N	f	\N
291d6766-53ec-41ed-a822-82ceb6497938	YC2025-0006	九龙街道广岳大道一段法院车站旁	2025天网新建	cat-yuechi-2025	岳池县	106.459079	30.532285	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:0.8/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.347	2026-04-21 06:42:42.347	\N	\N	\N	\N	f	\N
1c783d76-989a-4318-8522-3645a532a9c8	YC2025-0007	九龙街道广岳大道-成果路路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.459274	30.531939	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:1/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.348	2026-04-21 06:42:42.348	\N	\N	\N	\N	f	\N
c877e9a7-474b-4d45-9f22-85442b91ec35	YC2025-0008	九龙街道广岳大道-成果路路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.460073	30.532643	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.35	2026-04-21 06:42:42.35	\N	\N	\N	\N	f	\N
9adfd2f4-f600-453a-9932-5da4d132f038	YC2025-0009	九龙街道广岳大道与成果路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.460462	30.531806	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:0.9/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.351	2026-04-21 06:42:42.351	\N	\N	\N	\N	f	\N
1a1c6ad2-ffcf-4a9d-a046-7fae6b2b58ff	YC2025-0010	九龙街道广岳大道-成果路路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.460521	30.532119	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:0.8/1.1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.353	2026-04-21 06:42:42.353	\N	\N	\N	\N	f	\N
5949bc5b-e922-461e-b240-ab55ec40d153	YC2025-0011	九龙街道大西街东一段号	2025天网新建	cat-yuechi-2025	岳池县	106.460555	30.532337	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:3/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.354	2026-04-21 06:42:42.354	\N	\N	\N	\N	f	\N
7c3fa908-071f-4b58-8c3f-fa99e648b2e5	YC2025-0012	九龙街道大西街东一段号前人行道	2025天网新建	cat-yuechi-2025	岳池县	106.460445	30.531778	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.356	2026-04-21 06:42:42.356	\N	\N	\N	\N	f	\N
cf6476ca-191f-4cfb-8e8b-407d70a1c8b0	YC2025-0013	九龙街道成果路-广岳大道路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.460216	30.532952	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.358	2026-04-21 06:42:42.358	\N	\N	\N	\N	f	\N
672964d3-b9eb-4457-afc3-237916bf8fc3	YC2025-0014	九龙街道成果街号大门旁枪	2025天网新建	cat-yuechi-2025	岳池县	106.460364	30.534005	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.359	2026-04-21 06:42:42.359	\N	\N	\N	\N	f	\N
a2ab9821-fbf3-4809-9e40-278602023b3f	YC2025-0015	九龙街道银城东路与广岳大道十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.4629	30.532546	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.361	2026-04-21 06:42:42.361	\N	\N	\N	\N	f	\N
1bfca046-b603-436c-8cb4-32975f4f43ab	YC2025-0016	九龙街道银城东路与广岳大道十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.462925	30.531229	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.362	2026-04-21 06:42:42.362	\N	\N	\N	\N	f	\N
4313969b-43b8-450c-a013-712cb6957f54	YC2025-0017	九龙街道银城东路与广岳大道十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.463135	30.532326	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:2/4m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.364	2026-04-21 06:42:42.364	\N	\N	\N	\N	f	\N
05553b2d-8b2c-4553-bdc6-501bd59c6e79	YC2025-0018	九龙街道广岳大道与银城东路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.463682	30.531407	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1	2026-04-21 06:42:42.365	2026-04-21 06:42:42.365	\N	\N	\N	\N	f	\N
7453da5b-abcf-44c8-806b-cc30c903e793	YC2025-0019	九龙街道广岳大道与银城东路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.463758	30.531731	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.366	2026-04-21 06:42:42.366	\N	\N	\N	\N	f	\N
1ffccfab-c013-4fd5-a687-da5c73ddf7d9	YC2025-0020	九龙街道广岳大道与银城东路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.463768	30.531712	\N	OFFLINE	\N	\N	\N	\N	支臂:0.7/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.368	2026-04-21 06:42:42.368	\N	\N	\N	\N	f	\N
00911fcb-7700-4b0d-ab35-498cf0e712ad	YC2025-0021	九龙街道广岳大道余家河广场右侧	2025天网新建	cat-yuechi-2025	岳池县	106.463497	30.531386	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.37	2026-04-21 06:42:42.37	\N	\N	\N	\N	f	\N
bfdc2009-e0f2-47ca-9edb-b62f91f3bf4c	YC2025-0022	九龙街道公拱路第二幼儿园对面	2025天网新建	cat-yuechi-2025	岳池县	106.463261	30.539491	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:3m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.371	2026-04-21 06:42:42.371	\N	\N	\N	\N	f	\N
3de50fad-a49f-49d0-b3df-b60daaa9fb13	YC2025-0023	九龙街道广岳大道与银城东路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.461926	30.531609	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.373	2026-04-21 06:42:42.373	\N	\N	\N	\N	f	\N
b5e89e9b-9efa-4209-9434-aefb77f6d431	YC2025-0024	九龙街道大西街东一段号停车场	2025天网新建	cat-yuechi-2025	岳池县	106.461977	30.532079	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:3/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.374	2026-04-21 06:42:42.374	\N	\N	\N	\N	f	\N
e9924245-6737-4c85-a185-01358202f959	YC2025-0025	九龙街道广岳大道一段号	2025天网新建	cat-yuechi-2025	岳池县	106.462033	30.531556	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.375	2026-04-21 06:42:42.375	\N	\N	\N	\N	f	\N
659feda4-b26e-4c66-ae77-ae4791f091e4	YC2025-0026	九龙街道广岳大道与银城东路十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.4623	30.531932	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:1.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.377	2026-04-21 06:42:42.377	\N	\N	\N	\N	f	\N
af8effea-37fe-4603-9668-03eb32c818fd	YC2025-0027	九龙街道银城东与广岳大道十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.462651	30.53096	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.378	2026-04-21 06:42:42.378	\N	\N	\N	\N	f	\N
354df818-87b9-4d12-b83a-d7cc63e92a71	YC2025-0028	九龙街道花田路与广岳大道十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.465834	30.530704	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.379	2026-04-21 06:42:42.379	\N	\N	\N	\N	f	\N
961094fa-9eee-457c-9984-f86449a634aa	YC2025-0029	九龙街道花田路与广岳大道十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.466056	30.530811	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.381	2026-04-21 06:42:42.381	\N	\N	\N	\N	f	\N
3c1e1013-1f31-41e5-b0d6-37e94484167e	YC2025-0030	九龙街道广岳大道与花田路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.465427	30.531185	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x2	2026-04-21 06:42:42.382	2026-04-21 06:42:42.382	\N	\N	\N	\N	f	\N
150cdb91-f0cc-4f21-9840-088f2fbaf688	YC2025-0031	九龙街道花田路与广岳大道十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.465971	30.531736	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.384	2026-04-21 06:42:42.384	\N	\N	\N	\N	f	\N
0d2dfa0e-ef6b-4d0e-949e-a3eb0b1fd201	YC2025-0032	九龙街道花田路与广岳大道十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.466196	30.531975	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.385	2026-04-21 06:42:42.385	\N	\N	\N	\N	f	\N
6f5e2f93-9a73-4e7b-a6c4-c0c854e01900	YC2025-0033	九龙街道广岳大道与花田路十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.465374	30.531492	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.387	2026-04-21 06:42:42.387	\N	\N	\N	\N	f	\N
d5eb5694-deda-4652-8de6-331c62cdecb5	YC2025-0034	九龙街道广岳大道与花田路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.466327	30.530994	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.388	2026-04-21 06:42:42.388	\N	\N	\N	\N	f	\N
da34fc21-b90d-49de-94ff-0479bbb8656b	YC2025-0035	九龙街道广岳大道与花田路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.466384	30.531332	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.389	2026-04-21 06:42:42.389	\N	\N	\N	\N	f	\N
d3fc83cf-5e21-4396-a034-141115c126f0	YC2025-0036	花园镇翔凤大道辅道	2025天网新建	cat-yuechi-2025	岳池县	106.461514	30.550035	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:0.9/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.391	2026-04-21 06:42:42.391	\N	\N	\N	\N	f	\N
39975705-d54b-484a-88b1-1d7d86551247	YC2025-0037	花园镇花园路东三段与花园路丁字路口	2025天网新建	cat-yuechi-2025	岳池县	106.459236	30.550837	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:0.8/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.392	2026-04-21 06:42:42.392	\N	\N	\N	\N	f	\N
c0d8afbd-40aa-4514-9e55-0f7bc1d07356	YC2025-0038	花园镇花园路与花园路东三段丁字路口北侧	2025天网新建	cat-yuechi-2025	岳池县	106.459147	30.55119	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:1.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.394	2026-04-21 06:42:42.394	\N	\N	\N	\N	f	\N
6cd8d659-afc0-4f86-b95d-891ebddf829e	YC2025-0039	花园镇花园路广安电力职业技术学校	2025天网新建	cat-yuechi-2025	岳池县	106.461349	30.553566	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.395	2026-04-21 06:42:42.395	\N	\N	\N	\N	f	\N
f654fe42-9724-495d-a651-5b48cc240cb6	YC2025-0040	花园镇花园路东二路号东湖学校左侧	2025天网新建	cat-yuechi-2025	岳池县	106.460253	30.550061	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.397	2026-04-21 06:42:42.397	\N	\N	\N	\N	f	\N
913add80-d4d1-484b-8a29-66a2b0afce54	YC2025-0041	花园镇花园路东二路号东湖学校右侧	2025天网新建	cat-yuechi-2025	岳池县	106.460002	30.549941	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.7m | 法兰:90° | 箱子:侧面	2026-04-21 06:42:42.398	2026-04-21 06:42:42.398	\N	\N	\N	\N	f	\N
15161e2c-501d-47de-84b8-2b55b0893148	YC2025-0042	花园镇花园路号东湖学校对面	2025天网新建	cat-yuechi-2025	岳池县	106.457666	30.550852	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.8m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.4	2026-04-21 06:42:42.4	\N	\N	\N	\N	f	\N
110cf63c-464b-4e8e-aad7-a592a4677af1	YC2025-0043	花园镇花园路-花园路三段北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.458903	30.551814	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:0.6m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.401	2026-04-21 06:42:42.401	\N	\N	\N	\N	f	\N
196e9814-c776-42cb-aeec-1956b5365239	YC2025-0044	花园镇花园路-花园路东三段北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.458904	30.551656	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.6m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.402	2026-04-21 06:42:42.402	\N	\N	\N	\N	f	\N
588f7c17-2d1a-41de-9b83-640a1ef14c8d	YC2025-0045	花园镇翔凤大道南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.461798	30.548599	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.404	2026-04-21 06:42:42.404	\N	\N	\N	\N	f	\N
0625dcb1-4808-408f-bfa4-a0e0a6f7d721	YC2025-0046	花园镇翔凤大道与花园路东三段南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.461535	30.548877	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.405	2026-04-21 06:42:42.405	\N	\N	\N	\N	f	\N
911e952c-a41d-435b-8f3f-ed90258e56b2	YC2025-0047	花园镇翔凤大道与花园路东三段西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.46143	30.549339	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.406	2026-04-21 06:42:42.406	\N	\N	\N	\N	f	\N
87b88f06-5e10-4c3f-b5f8-9da604842a1f	YC2025-0048	花园镇翔凤大道与花园路东三段西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.461543	30.549529	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.408	2026-04-21 06:42:42.408	\N	\N	\N	\N	f	\N
21900318-846a-46c4-8b01-68afa8c73eaf	YC2025-0049	花园镇翔凤大道北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.462551	30.549528	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.409	2026-04-21 06:42:42.409	\N	\N	\N	\N	f	\N
30fe316b-868d-44b4-a39b-c5d7f30c45a4	YC2025-0050	花园镇翔凤大道与花园路东三段北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.462344	30.549716	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.411	2026-04-21 06:42:42.411	\N	\N	\N	\N	f	\N
6e2b8ccd-15b0-4b56-950b-b5ebe5df8379	YC2025-0051	花园镇花园路东二段17号	2025天网新建	cat-yuechi-2025	岳池县	106.458275	30.54803	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.8/1.2m | 法兰:180° | 箱子:侧面	2026-04-21 06:42:42.412	2026-04-21 06:42:42.412	\N	\N	\N	\N	f	\N
355a26f4-4e33-4c38-b47c-6d4aafc2e6f0	YC2025-0052	花园镇花路东二段9号	2025天网新建	cat-yuechi-2025	岳池县	106.458293	30.548277	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.8/1.2m | 法兰:180° | 箱子:侧面	2026-04-21 06:42:42.414	2026-04-21 06:42:42.414	\N	\N	\N	\N	f	\N
bb567376-b707-4664-bb1a-949f4504bdf4	YC2025-0053	九龙街道安拱路东一段号对面	2025天网新建	cat-yuechi-2025	岳池县	106.460978	30.540027	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1	2026-04-21 06:42:42.415	2026-04-21 06:42:42.415	\N	\N	\N	\N	f	\N
1645a9fc-ef71-4476-83fd-1017adc6bdfe	YC2025-0054	九龙街道成果路94号	2025天网新建	cat-yuechi-2025	岳池县	106.460997	30.537937	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.416	2026-04-21 06:42:42.416	\N	\N	\N	\N	f	\N
cef7f333-be96-4e1e-bbcd-c08829735d10	YC2025-0055	九龙街道成果路与安拱路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.461242	30.539385	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:2.5/0.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.418	2026-04-21 06:42:42.418	\N	\N	\N	\N	f	\N
abc79b81-87f4-40a5-a50c-72526fc17a2e	YC2025-0056	九龙街道成果路号五里排小区	2025天网新建	cat-yuechi-2025	岳池县	106.46127	30.540306	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.419	2026-04-21 06:42:42.419	\N	\N	\N	\N	f	\N
2cd9d52f-c82c-47ef-99fe-8d87e8873a63	YC2025-0057	九龙街道安拱路与成果路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.461703	30.539898	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.421	2026-04-21 06:42:42.421	\N	\N	\N	\N	f	\N
bef33072-5837-421c-b91a-5e7492d431b2	YC2025-0058	九龙街道安拱路与成果路十字路口	2025天网新建	cat-yuechi-2025	岳池县	106.461821	30.539688	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:3/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.422	2026-04-21 06:42:42.422	\N	\N	\N	\N	f	\N
d4f38a28-8053-46fb-bb90-58b52f306a19	YC2025-0059	九龙街道安拱路东一段号	2025天网新建	cat-yuechi-2025	岳池县	106.46076	30.539821	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:4/0.9m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.424	2026-04-21 06:42:42.424	\N	\N	\N	\N	f	\N
6b674b45-6907-474c-a842-00af706d9d78	YC2025-0060	九龙街道花田路与安拱路十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.465979	30.537217	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.425	2026-04-21 06:42:42.425	\N	\N	\N	\N	f	\N
5917e1c2-18f6-40bd-9644-08f1e5e831b9	YC2025-0061	九龙街道花田路与安拱路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.466217	30.537469	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.426	2026-04-21 06:42:42.426	\N	\N	\N	\N	f	\N
57a7416e-fcdf-4864-9e90-80201d28ad07	YC2025-0062	九龙街道花田路与安拱路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.467043	30.537488	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:1.6/4m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.428	2026-04-21 06:42:42.428	\N	\N	\N	\N	f	\N
6e759e34-1234-4090-9074-b8910938c455	YC2025-0063	九龙街道安拱路与银城东路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.464628	30.538905	\N	OFFLINE	\N	\N	\N	\N	支臂:3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.429	2026-04-21 06:42:42.429	\N	\N	\N	\N	f	\N
0fb4af6d-1fd1-4bc4-ba17-3efbca0cba17	YC2025-0064	九龙街道安拱路与银城东路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.464669	30.539257	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.43	2026-04-21 06:42:42.43	\N	\N	\N	\N	f	\N
b3cb6d86-6514-410a-9fd4-e27f2006c52f	YC2025-0065	九龙街道安拱路与银城东路十字路口北侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.4633	30.539706	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.432	2026-04-21 06:42:42.432	\N	\N	\N	\N	f	\N
bbfc2cfc-2bc5-4582-817c-f7937735b74b	YC2025-0066	九龙街道安拱路与花田路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.466039	30.537959	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.5/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.433	2026-04-21 06:42:42.433	\N	\N	\N	\N	f	\N
aec29209-d50c-483e-b9a2-fe0d2bead2ca	YC2025-0067	九龙街道安拱路与花田路十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.466267	30.538044	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.7/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.435	2026-04-21 06:42:42.435	\N	\N	\N	\N	f	\N
4beec8e6-733f-4b24-a476-868b411ba646	YC2025-0068	九龙街道安拱路与花田路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.466664	30.537474	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.2/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.436	2026-04-21 06:42:42.436	\N	\N	\N	\N	f	\N
d3c0b8a7-441a-4b70-9d69-f7120df49011	YC2025-0069	九龙街道成果路号铁路小区大门旁	2025天网新建	cat-yuechi-2025	岳池县	106.461666	30.541998	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.8/1.7m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.437	2026-04-21 06:42:42.437	\N	\N	\N	\N	f	\N
01ccf180-47e6-4c7c-be26-0ea636d7a70c	YC2025-0070	九龙街道成果路丁字路口亿联旁南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.461599	30.542176	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.439	2026-04-21 06:42:42.439	\N	\N	\N	\N	f	\N
7560bedd-8f95-4f4f-9b08-76a9e6c81cea	YC2025-0071	九龙街道成果路丁字路口亿联旁	2025天网新建	cat-yuechi-2025	岳池县	106.461382	30.54259	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.6/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.44	2026-04-21 06:42:42.44	\N	\N	\N	\N	f	\N
e80a0289-d6b7-437e-9eb9-cd767180b7f8	YC2025-0072	九龙街道翔凤大道与东湖路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.45955	30.544548	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.442	2026-04-21 06:42:42.442	\N	\N	\N	\N	f	\N
97e76059-68a7-46a3-b693-b80741806471	YC2025-0073	九龙街道翔凤大道与东湖路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.459977	30.544858	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.8/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.443	2026-04-21 06:42:42.443	\N	\N	\N	\N	f	\N
d73a21e5-4cdc-48f3-bb23-6daab23715f4	YC2025-0074	九龙街道翔凤大道与东湖路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.460089	30.545015	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:0.8/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.445	2026-04-21 06:42:42.445	\N	\N	\N	\N	f	\N
ae79fc49-216f-4ad2-ac6a-4268caa34259	YC2025-0075	花园镇翔凤大道-东湖路路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.460129	30.545787	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.9/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.446	2026-04-21 06:42:42.446	\N	\N	\N	\N	f	\N
b60c5ec2-59dd-41c1-8a64-8169ca5ed876	YC2025-0076	花园镇翔凤大道-东湖路路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.459797	30.546004	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:0.6/1.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.447	2026-04-21 06:42:42.447	\N	\N	\N	\N	f	\N
90ccea0f-d391-47dc-a6f1-1b07fa4ee35d	YC2025-0077	九龙街道翔凤大道与安拱路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.458581	30.539434	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:3.3/2.7m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.449	2026-04-21 06:42:42.449	\N	\N	\N	\N	f	\N
0874787b-2c5b-495a-8f4f-49d69dc14c52	YC2025-0078	九龙街道翔凤大道与安拱路十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.45867	30.540666	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.45	2026-04-21 06:42:42.45	\N	\N	\N	\N	f	\N
25557c11-e2a3-483f-9030-3f8fc409e4b6	YC2025-0079	九龙街道安拱路与翔凤大道十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.459419	30.539904	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:4/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.452	2026-04-21 06:42:42.452	\N	\N	\N	\N	f	\N
d188c8bc-42db-47a1-a0f7-69a5bad624b3	YC2025-0080	九龙街道安拱路与翔凤大道十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.45943	30.540148	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:0.8/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.453	2026-04-21 06:42:42.453	\N	\N	\N	\N	f	\N
4590262d-8fa4-4e72-9891-a48302c9f48b	YC2025-0081	九龙街道建设东一段号	2025天网新建	cat-yuechi-2025	岳池县	106.45835	30.534865	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.455	2026-04-21 06:42:42.455	\N	\N	\N	\N	f	\N
71106791-2dff-44d3-aad6-3a8a60ecd8fa	YC2025-0082	九龙街道建设东段号路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.459499	30.53488	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:0.9/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.456	2026-04-21 06:42:42.456	\N	\N	\N	\N	f	\N
ca15e12b-9199-4f49-8ed6-c8579944e971	YC2025-0083	九龙街道建设路东一段号	2025天网新建	cat-yuechi-2025	岳池县	106.45991	30.534664	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:1/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.457	2026-04-21 06:42:42.457	\N	\N	\N	\N	f	\N
caf33b3a-3187-4ffb-b8c2-ff099a1c6565	YC2025-0084	九龙街道成果路与建设路十字路口北侧以西枪	2025天网新建	cat-yuechi-2025	岳池县	106.460471	30.535251	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.459	2026-04-21 06:42:42.459	\N	\N	\N	\N	f	\N
8132fc65-2a9d-456e-b3e7-a283932b359f	YC2025-0085	九龙街道建设路与成果路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.46084	30.534731	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.6/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.46	2026-04-21 06:42:42.46	\N	\N	\N	\N	f	\N
4499791a-376d-452f-9373-f390886866c4	YC2025-0086	九龙街道建设路东一段号旁	2025天网新建	cat-yuechi-2025	岳池县	106.460965	30.534552	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.462	2026-04-21 06:42:42.462	\N	\N	\N	\N	f	\N
b37b7c11-d0df-4d2e-8ef9-451aad69cbc3	YC2025-0147	朝阳街道东城明珠栋南号前	2025天网新建	cat-yuechi-2025	岳池县	106.457985	30.523901	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.547	2026-04-21 06:42:42.547	\N	\N	\N	\N	f	\N
fda89685-610c-4886-8a6c-c9d8c9cfe1d5	YC2025-0087	九龙街道成果路与建设路十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.460543	30.535076	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.463	2026-04-21 06:42:42.463	\N	\N	\N	\N	f	\N
bf414860-d999-4ed0-a575-947f55e71be4	YC2025-0088	九龙街道成果街210号	2025天网新建	cat-yuechi-2025	岳池县	106.460267	30.53435	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:0.8/3.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.465	2026-04-21 06:42:42.465	\N	\N	\N	\N	f	\N
2044836b-61e1-49a4-a6ec-5e4cb759b7c0	YC2025-0089	九龙街道建设路与银城东路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.462434	30.534354	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:3m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.466	2026-04-21 06:42:42.466	\N	\N	\N	\N	f	\N
53a4d513-d3cf-4b60-8e09-6c7f9b9f5814	YC2025-0090	九龙街道建设路与银城东路十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.462832	30.534492	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.8/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.467	2026-04-21 06:42:42.467	\N	\N	\N	\N	f	\N
22f68406-52c3-468e-8346-af37427c5f27	YC2025-0091	九龙街道建设路与银城东路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.463825	30.534173	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:0.5/4m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.469	2026-04-21 06:42:42.469	\N	\N	\N	\N	f	\N
262f36b2-bf98-4039-9a29-94d66b775763	YC2025-0092	九龙街道建设路与银城东路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.463926	30.534272	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.47	2026-04-21 06:42:42.47	\N	\N	\N	\N	f	\N
34caf235-a78e-42e4-b412-d28d5ff784f1	YC2025-0093	九龙街道建设路与花田路十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.465851	30.534085	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.472	2026-04-21 06:42:42.472	\N	\N	\N	\N	f	\N
5dd4675c-ac10-4b07-a95c-07cd1aae367c	YC2025-0094	九龙街道花田路与建设路十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.466418	30.534321	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.473	2026-04-21 06:42:42.473	\N	\N	\N	\N	f	\N
68c4b973-10c3-4430-82b2-323c4af3edc1	YC2025-0095	九龙街道花田路与建设路十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.466201	30.53462	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.474	2026-04-21 06:42:42.474	\N	\N	\N	\N	f	\N
32fd2352-e696-4891-b063-2664e929b1b1	YC2025-0096	九龙街道花田路上段与惠民街Y字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.466552	30.53559	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.476	2026-04-21 06:42:42.476	\N	\N	\N	\N	f	\N
4ae50745-3d01-4aa1-b415-e65e41bda804	YC2025-0097	九龙街道惠民街苟角土鳝鱼对面	2025天网新建	cat-yuechi-2025	岳池县	106.467563	30.536271	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.477	2026-04-21 06:42:42.477	\N	\N	\N	\N	f	\N
be180a41-781c-4c0a-a198-f2990975af49	YC2025-0098	顾县镇G金城北街号球机	2025天网新建	cat-yuechi-2025	岳池县	106.46324	30.663743	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.479	2026-04-21 06:42:42.479	\N	\N	\N	\N	f	\N
b8e55b4f-ffb9-4f41-a72e-82ac22644015	YC2025-0099	顾县镇中华街号球机	2025天网新建	cat-yuechi-2025	岳池县	106.463899	30.658845	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.48	2026-04-21 06:42:42.48	\N	\N	\N	\N	f	\N
320915b4-2f54-4a0e-9d82-6f2146c67847	YC2025-0100	顾县镇团结街号球机	2025天网新建	cat-yuechi-2025	岳池县	106.46597	30.658626	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.481	2026-04-21 06:42:42.481	\N	\N	\N	\N	f	\N
4d4e7b20-466d-4036-812d-43048f851b86	YC2025-0101	顾县镇长兴路号球机	2025天网新建	cat-yuechi-2025	岳池县	106.467258	30.659474	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.483	2026-04-21 06:42:42.483	\N	\N	\N	\N	f	\N
dc2d6f0c-9e93-4a30-97d7-a06aba015361	YC2025-0102	顾县镇平安街号对面球机	2025天网新建	cat-yuechi-2025	岳池县	106.46962	30.658443	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.484	2026-04-21 06:42:42.484	\N	\N	\N	\N	f	\N
8911623e-8193-4092-aebc-0e74b354ebb1	YC2025-0103	顾县平安路号球机	2025天网新建	cat-yuechi-2025	岳池县	106.470498	30.658424	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.486	2026-04-21 06:42:42.486	\N	\N	\N	\N	f	\N
ba734f85-57a2-4a9f-a110-fe83bba4190a	YC2025-0104	顾县镇顾兴街号球机	2025天网新建	cat-yuechi-2025	岳池县	106.465976	30.659556	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.487	2026-04-21 06:42:42.487	\N	\N	\N	\N	f	\N
24a74a8e-9770-45b5-9d2e-1f6d46a867d0	YC2025-0105	苟角镇古井街号球机	2025天网新建	cat-yuechi-2025	岳池县	106.527686	30.627453	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.488	2026-04-21 06:42:42.488	\N	\N	\N	\N	f	\N
29ecf2c1-7155-4dad-af1f-2667df0cc7c4	YC2025-0106	九龙街道银城东路号启睿第一实验学校	2025天网新建	cat-yuechi-2025	岳池县	106.463713	30.537632	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.49	2026-04-21 06:42:42.49	\N	\N	\N	\N	f	\N
28b3ea03-4568-4796-b0f6-caeab6943b1b	YC2025-0107	九龙街道银城东路号	2025天网新建	cat-yuechi-2025	岳池县	106.464154	30.538411	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x2 | 支臂:1.8/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.491	2026-04-21 06:42:42.491	\N	\N	\N	\N	f	\N
6fb0cd38-cd78-46f0-a76b-d4567e571377	YC2025-0108	九龙街道银城东路与安拱路十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.463959	30.538965	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.9/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.492	2026-04-21 06:42:42.492	\N	\N	\N	\N	f	\N
8d3ad941-f857-4928-8958-231df8bd271f	YC2025-0109	九龙街道银城东路号安置房门口	2025天网新建	cat-yuechi-2025	岳池县	106.46437	30.540311	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.494	2026-04-21 06:42:42.494	\N	\N	\N	\N	f	\N
c6dbffde-aea6-4bf8-ac9c-bae46e9ee2ed	YC2025-0110	九龙街道银城东路号安置房门口	2025天网新建	cat-yuechi-2025	岳池县	106.464172	30.540396	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.495	2026-04-21 06:42:42.495	\N	\N	\N	\N	f	\N
77096170-b640-4c29-93dd-90c8b5db7878	YC2025-0111	花园镇御景城幼儿园左侧	2025天网新建	cat-yuechi-2025	岳池县	106.465505	30.552837	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.496	2026-04-21 06:42:42.496	\N	\N	\N	\N	f	\N
efa79643-4280-4129-8227-bc5abae248b1	YC2025-0112	花园镇御景城幼儿园右侧	2025天网新建	cat-yuechi-2025	岳池县	106.466033	30.553226	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.498	2026-04-21 06:42:42.498	\N	\N	\N	\N	f	\N
65600402-c54f-41e4-8aa6-d882e77b186c	YC2025-0113	九龙街道站前大道与广岳大道十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.468879	30.531295	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.499	2026-04-21 06:42:42.499	\N	\N	\N	\N	f	\N
bdf7744c-ce56-44de-a87c-3f6fc94d543e	YC2025-0114	九龙街道站前大道与广岳大道十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.469251	30.531536	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪机x1	2026-04-21 06:42:42.501	2026-04-21 06:42:42.501	\N	\N	\N	\N	f	\N
6f9bdd5f-498c-4089-b286-45cb8c0128da	YC2025-0115	九龙街道站前大道号	2025天网新建	cat-yuechi-2025	岳池县	106.469109	30.532986	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪机x1 | 支臂:0.7/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.502	2026-04-21 06:42:42.502	\N	\N	\N	\N	f	\N
9d9355a5-ded2-4b5d-9cd9-8dd7d7d608ed	YC2025-0179	九龙街道广岳大道至土门铺村东侧以东枪	2025天网新建	cat-yuechi-2025	岳池县	106.478013	30.530021	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1	2026-04-21 06:42:42.592	2026-04-21 06:42:42.592	\N	\N	\N	\N	f	\N
bfbe5c5c-26e1-4c87-8b36-251c4ce33161	YC2025-0116	九龙街道银城东路与建设路十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.463154	30.533819	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.6/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.504	2026-04-21 06:42:42.504	\N	\N	\N	\N	f	\N
8bc7f4cf-bb01-48d8-8d9a-0acf64f0cd1d	YC2025-0117	九龙街道银城东路号	2025天网新建	cat-yuechi-2025	岳池县	106.46351	30.53394	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:1.6/4m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.505	2026-04-21 06:42:42.505	\N	\N	\N	\N	f	\N
ca5c2e99-6c95-4025-886e-6199ab97eb69	YC2025-0118	九龙街道建设路与站前大道丁字路口北侧	2025天网新建	cat-yuechi-2025	岳池县	106.468523	30.533721	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.7/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.506	2026-04-21 06:42:42.506	\N	\N	\N	\N	f	\N
28a3b98a-8449-419e-a5b5-85d7ee437aa9	YC2025-0119	九龙街道建设路东二段与站前大道丁字路口南侧	2025天网新建	cat-yuechi-2025	岳池县	106.468784	30.533499	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:0.7/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.508	2026-04-21 06:42:42.508	\N	\N	\N	\N	f	\N
83a37dd0-5ce8-4e9b-85e9-e534853b6ab5	YC2025-0120	九龙街道广岳大道向家沟村招呼站西北侧枪	2025天网新建	cat-yuechi-2025	岳池县	106.478453	30.53039	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.509	2026-04-21 06:42:42.509	\N	\N	\N	\N	f	\N
5aa41b7a-2046-4d20-844e-1c80a3620a5f	YC2025-0121	九龙街道丝绸路与花田路十字路口	2025天网新建	cat-yuechi-2025	岳池县	106.46571	30.526464	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.51	2026-04-21 06:42:42.51	\N	\N	\N	\N	f	\N
47ff90e0-c2b2-4c22-b357-e30a7bccec41	YC2025-0122	九龙街道丝绸路与花田路十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.464413	30.526637	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3	2026-04-21 06:42:42.512	2026-04-21 06:42:42.512	\N	\N	\N	\N	f	\N
56a44983-8933-4257-b7b9-bcc59d9ecd99	YC2025-0123	九龙街道银城东路与建设路十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.463272	30.534881	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.3/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.513	2026-04-21 06:42:42.513	\N	\N	\N	\N	f	\N
a050cd27-dbf5-451a-a6e2-dcb23cfb9ef9	YC2025-0124	九龙街道银城东路与建设路十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.463573	30.535095	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.515	2026-04-21 06:42:42.515	\N	\N	\N	\N	f	\N
49b5f987-f82b-432b-8256-a0edb0529337	YC2025-0125	朝阳街道成果路与龙凤路十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.458547	30.52343	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:2.4/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.516	2026-04-21 06:42:42.516	\N	\N	\N	\N	f	\N
c6abd877-545e-410a-936b-5ea36454f1e4	YC2025-0126	朝阳街道成果路与龙凤路十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.45863	30.524225	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.518	2026-04-21 06:42:42.518	\N	\N	\N	\N	f	\N
088a48cc-75b7-440e-938c-73a32623584d	YC2025-0127	朝阳街道成果路与龙凤路十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.458853	30.524511	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2+枪机x1	2026-04-21 06:42:42.519	2026-04-21 06:42:42.519	\N	\N	\N	\N	f	\N
5c138aba-6b83-4976-8359-521e14e0d55a	YC2025-0128	朝阳街道龙凤路与成果路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.458967	30.523598	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:3/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.521	2026-04-21 06:42:42.521	\N	\N	\N	\N	f	\N
74852106-2d88-49c2-a31c-63d357a28c9f	YC2025-0129	朝阳街道龙凤路与成果路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.459385	30.523724	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:3/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.522	2026-04-21 06:42:42.522	\N	\N	\N	\N	f	\N
f1f95306-7ff9-4fc8-b817-b1984ff7d552	YC2025-0130	朝阳街道银城中路与丝绸路十字路口	2025天网新建	cat-yuechi-2025	岳池县	106.46191	30.5264	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.523	2026-04-21 06:42:42.523	\N	\N	\N	\N	f	\N
1a74b270-7d7b-4c33-8f1c-274e62e1e979	YC2025-0131	朝阳街道丝绸路与成果路十字路口南侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.459181	30.526661	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x2	2026-04-21 06:42:42.525	2026-04-21 06:42:42.525	\N	\N	\N	\N	f	\N
acc145a0-2304-4074-960e-4f38e8ead1df	YC2025-0132	朝阳街道丝绸路与银城中路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.461516	30.526813	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1	2026-04-21 06:42:42.526	2026-04-21 06:42:42.526	\N	\N	\N	\N	f	\N
59bdcb0e-188a-4d63-ae86-9cdd859606a6	YC2025-0133	朝阳街道丝绸路-成果路路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.459768	30.526931	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.528	2026-04-21 06:42:42.528	\N	\N	\N	\N	f	\N
40136b93-0d18-4020-a119-87e397b4dfde	YC2025-0134	九龙街道丝绸路与银城中路十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.461242	30.527052	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1	2026-04-21 06:42:42.529	2026-04-21 06:42:42.529	\N	\N	\N	\N	f	\N
044ec8bb-ff41-41f4-88b4-d39c27f82fa0	YC2025-0135	四川省广安市岳池县丝绸路东一段-成果路北侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.459254	30.527738	\N	OFFLINE	\N	\N	\N	\N		2026-04-21 06:42:42.53	2026-04-21 06:42:42.53	\N	\N	\N	\N	f	\N
071395d8-c501-4e4f-b06a-83c95896798d	YC2025-0136	九龙街道银城东路与丝绸路十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.46197	30.527375	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1	2026-04-21 06:42:42.532	2026-04-21 06:42:42.532	\N	\N	\N	\N	f	\N
d8c5b4b5-20a4-4a01-9117-f27fdc470276	YC2025-0137	朝阳街道银城东路与丝绸路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.462131	30.526345	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.533	2026-04-21 06:42:42.533	\N	\N	\N	\N	f	\N
299202a4-e449-407b-9f11-c99b41e377b4	YC2025-0138	九龙街道银城东路与丝绸路十北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.462365	30.527255	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.535	2026-04-21 06:42:42.535	\N	\N	\N	\N	f	\N
cd0636b7-cf95-42c4-98f8-5fb3174afe85	YC2025-0139	朝阳街道丝绸路与银城东十字路口路东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.462684	30.52664	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3	2026-04-21 06:42:42.536	2026-04-21 06:42:42.536	\N	\N	\N	\N	f	\N
5ec47c9e-cc83-4381-8b2d-f27ca87eaf5f	YC2025-0140	九龙街道丝绸路东二段号	2025天网新建	cat-yuechi-2025	岳池县	106.462801	30.526824	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.537	2026-04-21 06:42:42.537	\N	\N	\N	\N	f	\N
fe1c4f23-a142-44c7-a280-a2a081c3f819	YC2025-0141	朝阳街道丝绸路与花田路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.463943	30.526434	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3	2026-04-21 06:42:42.539	2026-04-21 06:42:42.539	\N	\N	\N	\N	f	\N
1e845049-8686-42ff-9ee3-e95430682a09	YC2025-0142	九龙街道站前大道贝恩幼儿园十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.467614	30.526039	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.54	2026-04-21 06:42:42.54	\N	\N	\N	\N	f	\N
bcc71915-b077-44b1-9af2-691e5f0631cc	YC2025-0143	九龙街道站前大道贝恩幼儿园十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.467497	30.52621	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.542	2026-04-21 06:42:42.542	\N	\N	\N	\N	f	\N
a063bf4e-af99-455f-a61f-06712390bd0f	YC2025-0144	朝阳街道丝绸路与花田路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.465896	30.526268	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.543	2026-04-21 06:42:42.543	\N	\N	\N	\N	f	\N
18dd368a-44a3-4540-b4ea-2f3bbb82eede	YC2025-0145	九龙街道花田路与丝绸路十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.46544	30.526864	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.544	2026-04-21 06:42:42.544	\N	\N	\N	\N	f	\N
7b01b698-6343-472d-b911-7b69eae6fc1e	YC2025-0148	朝阳街道龙凤路与成果路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.458279	30.523704	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:2.8/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.548	2026-04-21 06:42:42.548	\N	\N	\N	\N	f	\N
3a7ce10f-1524-4e90-b590-2763f4b70e56	YC2025-0149	朝阳街道成果路下段号翔凤学校后门	2025天网新建	cat-yuechi-2025	岳池县	106.458333	30.521767	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1 | 支臂:2/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.55	2026-04-21 06:42:42.55	\N	\N	\N	\N	f	\N
5f7a15ae-bb3e-48ed-b9ef-660914efbaaf	YC2025-0150	朝阳街道成果路幼儿园南侧	2025天网新建	cat-yuechi-2025	岳池县	106.458411	30.522837	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1 | 支臂:3.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.552	2026-04-21 06:42:42.552	\N	\N	\N	\N	f	\N
d7de23be-eb48-40d1-85d1-af07d742bb5e	YC2025-0151	朝阳街道花田路与龙凤路十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.464623	30.522417	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:2.5/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.553	2026-04-21 06:42:42.553	\N	\N	\N	\N	f	\N
d3402891-df2f-4e32-8a5e-aeb991f3d989	YC2025-0152	朝阳街道花田路与龙凤路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.46478	30.522589	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.9/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.554	2026-04-21 06:42:42.554	\N	\N	\N	\N	f	\N
4bb1a49d-a1a3-4d3b-aa90-fea1b0c4934d	YC2025-0153	朝阳街道花田路与龙凤路十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.464756	30.5234	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.556	2026-04-21 06:42:42.556	\N	\N	\N	\N	f	\N
7fbc9739-39d8-4478-8a18-19c42325a6f9	YC2025-0154	朝阳街道花田路与丝绸路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.465309	30.525702	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.1/2.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.558	2026-04-21 06:42:42.558	\N	\N	\N	\N	f	\N
4dddbb40-3988-4846-8f9e-23c6b54c2e9a	YC2025-0155	朝阳街道花田路与丝绸路十字路口	2025天网新建	cat-yuechi-2025	岳池县	106.46513	30.52594	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.559	2026-04-21 06:42:42.559	\N	\N	\N	\N	f	\N
0aeb383d-371f-4f31-a20f-a1fbcad03fa1	YC2025-0156	九龙街道余家河大门右侧	2025天网新建	cat-yuechi-2025	岳池县	106.472542	30.526635	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.56	2026-04-21 06:42:42.56	\N	\N	\N	\N	f	\N
7cac8645-1dca-4d39-84b2-e90a442fbaeb	YC2025-0157	朝阳街道龙凤路四段公厕旁	2025天网新建	cat-yuechi-2025	岳池县	106.472577	30.52192	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.562	2026-04-21 06:42:42.562	\N	\N	\N	\N	f	\N
c31307eb-d2a6-4547-9a5b-d79ce3d9b13e	YC2025-0158	九龙街道龙鑫美湖湾西侧	2025天网新建	cat-yuechi-2025	岳池县	106.472735	30.52587	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.563	2026-04-21 06:42:42.563	\N	\N	\N	\N	f	\N
a03616d3-7dd2-4554-bcad-96741811282a	YC2025-0159	九龙街道丝绸路龙鑫美湖湾南侧	2025天网新建	cat-yuechi-2025	岳池县	106.473088	30.525589	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3	2026-04-21 06:42:42.565	2026-04-21 06:42:42.565	\N	\N	\N	\N	f	\N
b2b3d658-b0cc-4362-a47e-5289338895fa	YC2025-0160	朝阳街道丝绸路凤腾龙玺北侧	2025天网新建	cat-yuechi-2025	岳池县	106.473415	30.525284	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.566	2026-04-21 06:42:42.566	\N	\N	\N	\N	f	\N
47140b4a-8a76-4ac6-8d12-aedb50ebb967	YC2025-0161	朝阳街道龙湖北二路东球机	2025天网新建	cat-yuechi-2025	岳池县	106.473547	30.527115	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.567	2026-04-21 06:42:42.567	\N	\N	\N	\N	f	\N
81e3fd06-30e3-475e-b1ef-eac2331b957f	YC2025-0162	朝阳街道龙凤路四段与川师大十字路口枪	2025天网新建	cat-yuechi-2025	岳池县	106.473068	30.521666	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.569	2026-04-21 06:42:42.569	\N	\N	\N	\N	f	\N
a9ef9790-0fb3-4a77-81cf-efb2cceefb5f	YC2025-0163	朝阳街道凤腾龙玺西侧	2025天网新建	cat-yuechi-2025	岳池县	106.472595	30.525044	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.57	2026-04-21 06:42:42.57	\N	\N	\N	\N	f	\N
0779a66b-ff21-4ad5-991f-e90a60b29dba	YC2025-0164	九龙街道文创公园地下停车场入口球机	2025天网新建	cat-yuechi-2025	岳池县	106.471471	30.531226	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.572	2026-04-21 06:42:42.572	\N	\N	\N	\N	f	\N
a3f5a5d0-705d-4461-9a7e-8d2321d0b47d	YC2025-0165	九龙街道广岳大道雍景湾旁	2025天网新建	cat-yuechi-2025	岳池县	106.472834	30.530664	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪机x1	2026-04-21 06:42:42.573	2026-04-21 06:42:42.573	\N	\N	\N	\N	f	\N
9437acb6-09bc-49b4-8c7e-06bcac22a857	YC2025-0166	九龙街道广岳大道雍景湾东侧	2025天网新建	cat-yuechi-2025	岳池县	106.47313	30.5303	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.574	2026-04-21 06:42:42.574	\N	\N	\N	\N	f	\N
8669c5f2-250c-4cb6-abcb-ef902c8f19c8	YC2025-0167	九龙街道广岳大道雍景湾对面	2025天网新建	cat-yuechi-2025	岳池县	106.473443	30.530307	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.576	2026-04-21 06:42:42.576	\N	\N	\N	\N	f	\N
df1610c3-fd39-4e73-af4e-056b4e0b76d9	YC2025-0168	九龙街道广岳大道雍景湾丁字路口	2025天网新建	cat-yuechi-2025	岳池县	106.473928	30.530619	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.577	2026-04-21 06:42:42.577	\N	\N	\N	\N	f	\N
341f532e-505c-4c15-9ca1-f87e97aae88a	YC2025-0169	九龙街道广岳大道文创公园丁字路口	2025天网新建	cat-yuechi-2025	岳池县	106.473016	30.531014	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.579	2026-04-21 06:42:42.579	\N	\N	\N	\N	f	\N
a51e76bb-b400-4a43-909a-b9e3edf9da82	YC2025-0170	九龙街道广岳大道与站前大道十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.468368	30.530764	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.58	2026-04-21 06:42:42.58	\N	\N	\N	\N	f	\N
46f399c1-9e20-4f5c-925b-b7afcacfbe35	YC2025-0171	九龙街道广岳大道与站前大道西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.468405	30.531126	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪机x1	2026-04-21 06:42:42.581	2026-04-21 06:42:42.581	\N	\N	\N	\N	f	\N
ae2e0b00-1061-4867-b961-89439ea41a85	YC2025-0172	九龙街道站前大道与广岳大道十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.468655	30.530376	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪机x1	2026-04-21 06:42:42.583	2026-04-21 06:42:42.583	\N	\N	\N	\N	f	\N
32a56c34-9ed8-49ab-bee6-513b836a28ae	YC2025-0173	九龙街道站前大道与广岳大道十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.469	30.530416	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.584	2026-04-21 06:42:42.584	\N	\N	\N	\N	f	\N
92f508cc-f538-45e4-974e-129a089e5782	YC2025-0174	九龙街道广岳大道与站前大道十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.469568	30.5307	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪机x1	2026-04-21 06:42:42.586	2026-04-21 06:42:42.586	\N	\N	\N	\N	f	\N
0bd1c140-eb58-4247-b3f3-932ba4f97b20	YC2025-0175	九龙街道广岳大道与站前大道十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.469811	30.531024	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.587	2026-04-21 06:42:42.587	\N	\N	\N	\N	f	\N
764fe4fa-ed6f-47a5-895c-0fb2551322c7	YC2025-0176	九龙街道文创公园游乐场入口球联	2025天网新建	cat-yuechi-2025	岳池县	106.475316	30.53118	\N	OFFLINE	\N	\N	\N	\N		2026-04-21 06:42:42.588	2026-04-21 06:42:42.588	\N	\N	\N	\N	f	\N
f5a9588f-e16c-4710-8646-324ac005618e	YC2025-0177	九龙街道广岳大道至土门铺村丁字路口西侧以南枪	2025天网新建	cat-yuechi-2025	岳池县	106.477292	30.530423	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.59	2026-04-21 06:42:42.59	\N	\N	\N	\N	f	\N
2e0dbf5f-92c9-427c-ab1a-6469c1aa296b	YC2025-0178	九龙街道广岳大道至土门铺村南侧以西枪	2025天网新建	cat-yuechi-2025	岳池县	106.47763	30.52976	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1	2026-04-21 06:42:42.591	2026-04-21 06:42:42.591	\N	\N	\N	\N	f	\N
b78e6f6d-045e-401e-aecc-2e66929c8718	YC2025-0180	九龙街道站前大道-锦绣路路口南侧	2025天网新建	cat-yuechi-2025	岳池县	106.469344	30.527524	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3	2026-04-21 06:42:42.594	2026-04-21 06:42:42.594	\N	\N	\N	\N	f	\N
ae252c2f-dd9e-4a65-ae23-69181c17a275	YC2025-0181	九龙街道站前大道上段-锦绣路路口北侧	2025天网新建	cat-yuechi-2025	岳池县	106.469675	30.527711	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.595	2026-04-21 06:42:42.595	\N	\N	\N	\N	f	\N
bbc17cb4-f823-4bcd-bdfe-c35b95db785f	YC2025-0182	九龙街道学苑路-锦绣路路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.471187	30.527278	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3	2026-04-21 06:42:42.597	2026-04-21 06:42:42.597	\N	\N	\N	\N	f	\N
61ddfec2-9d48-4201-a760-485497cf0a6a	YC2025-0183	九龙街道学苑路-锦绣路路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.47203	30.527398	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.598	2026-04-21 06:42:42.598	\N	\N	\N	\N	f	\N
9af9c229-816a-486d-aa55-3cc16c4f501a	YC2025-0184	九龙街道站前大道贝恩幼儿园十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.467927	30.525378	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.599	2026-04-21 06:42:42.599	\N	\N	\N	\N	f	\N
9aef3cb4-00cf-4c78-8e80-32d8ade6576d	YC2025-0185	九龙街道站前大道贝恩幼儿园十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.468041	30.526564	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪机x1	2026-04-21 06:42:42.601	2026-04-21 06:42:42.601	\N	\N	\N	\N	f	\N
50195473-3223-4c80-a237-0d295030ff8f	YC2025-0186	九龙街道站前大道贝恩幼儿园十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.468296	30.525634	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.602	2026-04-21 06:42:42.602	\N	\N	\N	\N	f	\N
4b4b38d5-551f-455e-ae94-60d134cbab9c	YC2025-0187	九龙街道站前大道贝恩幼儿园十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.468479	30.526916	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.604	2026-04-21 06:42:42.604	\N	\N	\N	\N	f	\N
68ee00b1-17c8-438b-8220-07d231ffd223	YC2025-0188	九龙街道站前大道贝恩幼儿园十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.468757	30.526091	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.605	2026-04-21 06:42:42.605	\N	\N	\N	\N	f	\N
75b14cc1-322c-432d-873d-5acf504306b6	YC2025-0189	九龙街道站前大道贝恩幼儿园十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.468789	30.525901	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.607	2026-04-21 06:42:42.607	\N	\N	\N	\N	f	\N
fbf52eff-f745-4f4e-909d-2ab09a71f0d1	YC2025-0190	九龙街道丝绸路第三幼儿园南侧	2025天网新建	cat-yuechi-2025	岳池县	106.471375	30.525743	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3	2026-04-21 06:42:42.608	2026-04-21 06:42:42.608	\N	\N	\N	\N	f	\N
7c98733f-4478-4799-ac93-c2e63a3e317b	YC2025-0191	朝阳街道丝绸路御府北侧	2025天网新建	cat-yuechi-2025	岳池县	106.471824	30.525451	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.609	2026-04-21 06:42:42.609	\N	\N	\N	\N	f	\N
ce31a3ea-1de1-450f-850a-9e1ea15bcbb6	YC2025-0192	岳池县九龙街道丝绸路御府小区高位	2025天网新建	cat-yuechi-2025	岳池县	106.472205	30.525288	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.611	2026-04-21 06:42:42.611	\N	\N	\N	\N	f	\N
b711563e-1f86-40c0-affa-fe96aa9c7328	YC2025-0193	九龙街道余家河大门左侧	2025天网新建	cat-yuechi-2025	岳池县	106.472438	30.525899	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3	2026-04-21 06:42:42.612	2026-04-21 06:42:42.612	\N	\N	\N	\N	f	\N
a9f5e044-f312-4033-a9c4-efaadbc63254	YC2025-0194	朝阳街道川师大七中幼儿园大门旁	2025天网新建	cat-yuechi-2025	岳池县	106.471435	30.521951	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.613	2026-04-21 06:42:42.613	\N	\N	\N	\N	f	\N
e7178e98-95eb-47f3-9968-4bca9e259129	YC2025-0195	朝阳街道川师大东侧对面	2025天网新建	cat-yuechi-2025	岳池县	106.471939	30.521382	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.615	2026-04-21 06:42:42.615	\N	\N	\N	\N	f	\N
5757122f-4060-4cd5-8ffc-0b1fef001428	YC2025-0196	朝阳街道川师大东侧	2025天网新建	cat-yuechi-2025	岳池县	106.471722	30.521485	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.616	2026-04-21 06:42:42.616	\N	\N	\N	\N	f	\N
da110879-3ba1-4326-a007-c56a76ef18b5	YC2025-0197	朝阳街道川师大北门对面	2025天网新建	cat-yuechi-2025	岳池县	106.470959	30.522197	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.618	2026-04-21 06:42:42.618	\N	\N	\N	\N	f	\N
7316944a-8401-4a4c-a4ea-22fce95c09c6	YC2025-0198	九龙街道丝绸路至土门铺村西侧以南枪	2025天网新建	cat-yuechi-2025	岳池县	106.475888	30.525035	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.619	2026-04-21 06:42:42.619	\N	\N	\N	\N	f	\N
a627494a-2734-4a4d-8365-26ab96510821	YC2025-0199	九龙街道丝绸路至土门铺村美湖湾西侧以北枪	2025天网新建	cat-yuechi-2025	岳池县	106.475988	30.52519	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.621	2026-04-21 06:42:42.621	\N	\N	\N	\N	f	\N
e14b403d-7b99-4e52-a96b-cf40469dfff2	YC2025-0200	九龙街道学苑路-锦绣路路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.476171	30.526918	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.622	2026-04-21 06:42:42.622	\N	\N	\N	\N	f	\N
72b37f9d-d5d6-479b-8fdf-f4a941ca6349	YC2025-0201	九龙街道丝绸路与土门铺村十字路口北侧以西枪	2025天网新建	cat-yuechi-2025	岳池县	106.476684	30.525619	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.624	2026-04-21 06:42:42.624	\N	\N	\N	\N	f	\N
9505208f-1966-44eb-be61-61eaa4f6fb79	YC2025-0202	九龙街道龙湖大道-锦绣路路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.47569	30.526786	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.625	2026-04-21 06:42:42.625	\N	\N	\N	\N	f	\N
4ee4f72d-7f33-4511-81f6-498af7215543	YC2025-0203	九龙街道翔凤大道与滨河东路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.455943	30.52369	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.626	2026-04-21 06:42:42.626	\N	\N	\N	\N	f	\N
7e26f467-477e-446a-b410-2c2888418eb9	YC2025-0204	朝阳街道滨河东路与翔凤大道十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.456453	30.523955	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1+枪机x3 | 支臂:0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.628	2026-04-21 06:42:42.628	\N	\N	\N	\N	f	\N
a154db1f-ba0f-4ece-acae-6bb6705d0489	YC2025-0205	朝阳街道滨河东路与翔凤大道十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.456552	30.524111	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.629	2026-04-21 06:42:42.629	\N	\N	\N	\N	f	\N
d2a84e8a-95c7-493d-a16d-f798db4669f8	YC2025-0206	九龙街道滨河东路与翔凤大道十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.456672	30.526968	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3	2026-04-21 06:42:42.631	2026-04-21 06:42:42.631	\N	\N	\N	\N	f	\N
7edbe08f-62bc-4d11-9fc1-5b1bef703970	YC2025-0207	九龙街道翔凤大道号前	2025天网新建	cat-yuechi-2025	岳池县	106.456669	30.528283	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1	2026-04-21 06:42:42.632	2026-04-21 06:42:42.632	\N	\N	\N	\N	f	\N
8290e529-86f7-47ab-9d92-9e7f5007c3d9	YC2025-0208	九龙街道翔凤大道与广岳大道十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.457342	30.531821	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.634	2026-04-21 06:42:42.634	\N	\N	\N	\N	f	\N
f5e29cc2-05af-436e-9845-d64405529714	YC2025-0209	九龙街道东湖路号	2025天网新建	cat-yuechi-2025	岳池县	106.455358	30.545742	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:1m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.635	2026-04-21 06:42:42.635	\N	\N	\N	\N	f	\N
b45bc19a-dfe1-4c84-80f1-3254bea56eb6	YC2025-0210	九龙街道荣耀城北侧河边	2025天网新建	cat-yuechi-2025	岳池县	106.455427	30.548103	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:1.2/周长42m	2026-04-21 06:42:42.637	2026-04-21 06:42:42.637	\N	\N	\N	\N	f	\N
e4d5dd11-6640-463c-9251-1d7d865d428d	YC2025-0211	花园镇花园路自生桥东侧	2025天网新建	cat-yuechi-2025	岳池县	106.455415	30.548602	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.5/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.638	2026-04-21 06:42:42.638	\N	\N	\N	\N	f	\N
52254165-f8be-4699-8867-90028c41789b	YC2025-0212	花园镇花园路东二段号东湖幼儿园左侧	2025天网新建	cat-yuechi-2025	岳池县	106.456777	30.54887	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.7/1.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.64	2026-04-21 06:42:42.64	\N	\N	\N	\N	f	\N
6b3da651-de47-4bd9-a9d9-dcf22c3d1cb0	YC2025-0213	花园镇花园路东二段号东湖幼儿园右侧	2025天网新建	cat-yuechi-2025	岳池县	106.45715	30.548417	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.5/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.642	2026-04-21 06:42:42.642	\N	\N	\N	\N	f	\N
cd6db5aa-6191-4890-b5b3-2444fcda6944	YC2025-0214	花园镇花园路号岳池县残疾人康复中心	2025天网新建	cat-yuechi-2025	岳池县	106.456357	30.54954	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:1.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.643	2026-04-21 06:42:42.643	\N	\N	\N	\N	f	\N
999a6a5d-e71d-47aa-abea-6082c3d5b0b4	YC2025-0215	花园镇花园路号旁	2025天网新建	cat-yuechi-2025	岳池县	106.455035	30.548344	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.5/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.645	2026-04-21 06:42:42.645	\N	\N	\N	\N	f	\N
089614e8-edcf-43bd-ad51-c953c00dd01b	YC2025-0216	花园镇东湖路桥头东侧	2025天网新建	cat-yuechi-2025	岳池县	106.457177	30.546814	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:1/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.646	2026-04-21 06:42:42.646	\N	\N	\N	\N	f	\N
faba6747-ea7d-4fe7-afad-aa689b91aad6	YC2025-0217	花园镇东湖路243号	2025天网新建	cat-yuechi-2025	岳池县	106.45567	30.546508	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:3m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.647	2026-04-21 06:42:42.647	\N	\N	\N	\N	f	\N
592c7d4e-0b23-4dad-b499-2b734e50338a	YC2025-0218	九龙街道翔凤大道与银城大道十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.455438	30.52051	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.5/0.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.649	2026-04-21 06:42:42.649	\N	\N	\N	\N	f	\N
c1027a10-f8ef-403d-9372-d291855e83f8	YC2025-0219	朝街道翔凤大道号	2025天网新建	cat-yuechi-2025	岳池县	106.454944	30.5217	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.65	2026-04-21 06:42:42.65	\N	\N	\N	\N	f	\N
18e20df4-47dc-4e5c-a96f-c4d4fce81f9a	YC2025-0220	朝阳街道滨河东路东二段号	2025天网新建	cat-yuechi-2025	岳池县	106.45112	30.522229	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1	2026-04-21 06:42:42.652	2026-04-21 06:42:42.652	\N	\N	\N	\N	f	\N
d63a6c46-d1e6-485e-8888-0ca2e8a1aed2	YC2025-0221	九龙街道滨河东路东二路号	2025天网新建	cat-yuechi-2025	岳池县	106.451283	30.522315	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.653	2026-04-21 06:42:42.653	\N	\N	\N	\N	f	\N
e8430e29-02fd-4096-ac3f-6d9b7a6edbba	YC2025-0222	九龙街道滨河西路声纳旁	2025天网新建	cat-yuechi-2025	岳池县	106.453962	30.537154	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:3m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.655	2026-04-21 06:42:42.655	\N	\N	\N	\N	f	\N
9130828e-10ab-49d7-9002-981bce723d2c	YC2025-0223	九龙街道东湖路号附号	2025天网新建	cat-yuechi-2025	岳池县	106.455249	30.543156	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.7/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.656	2026-04-21 06:42:42.656	\N	\N	\N	\N	f	\N
f03da56f-3a0f-4ee2-abd9-61e0840edb98	YC2025-0224	九龙街道花园路东一路55号	2025天网新建	cat-yuechi-2025	岳池县	106.454042	30.544414	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:2.5m | 法兰:90° | 箱子:侧面	2026-04-21 06:42:42.658	2026-04-21 06:42:42.658	\N	\N	\N	\N	f	\N
9c58c29d-e644-44fb-aac0-d5cd95bbd915	YC2025-0225	九龙街道花园路东一路号	2025天网新建	cat-yuechi-2025	岳池县	106.454076	30.544425	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.659	2026-04-21 06:42:42.659	\N	\N	\N	\N	f	\N
ac3ee221-bda2-481f-b119-e3198e054926	YC2025-0226	九龙街道东湖广场球机	2025天网新建	cat-yuechi-2025	岳池县	106.455565	30.544519	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1 | 支臂:1.5/球机m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.661	2026-04-21 06:42:42.661	\N	\N	\N	\N	f	\N
d264bf61-01f8-49d6-85fc-ee3cadca1d4a	YC2025-0227	九龙街道东湖路151号	2025天网新建	cat-yuechi-2025	岳池县	106.455093	30.544792	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:3m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.662	2026-04-21 06:42:42.662	\N	\N	\N	\N	f	\N
d945641d-0f1b-4efa-8b15-08a81aeecd09	YC2025-0228	九龙街道花园路假日绿洲	2025天网新建	cat-yuechi-2025	岳池县	106.451033	30.54442	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:1.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.663	2026-04-21 06:42:42.663	\N	\N	\N	\N	f	\N
ad9fffdc-e9a0-421d-b543-31056a5f86c0	YC2025-0229	九龙街道花园路假日绿洲对面	2025天网新建	cat-yuechi-2025	岳池县	106.451759	30.544715	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.9/1.7m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.665	2026-04-21 06:42:42.665	\N	\N	\N	\N	f	\N
5a9c4a91-59b5-4525-a574-19fa55edeb85	YC2025-0230	九龙街道花园路号	2025天网新建	cat-yuechi-2025	岳池县	106.45195	30.545103	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.9/0.7m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.666	2026-04-21 06:42:42.666	\N	\N	\N	\N	f	\N
56354adf-a64c-4527-b3cd-01d2f1bd5089	YC2025-0231	九龙街道花园路东一段3号	2025天网新建	cat-yuechi-2025	岳池县	106.45268	30.545163	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:3m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.668	2026-04-21 06:42:42.668	\N	\N	\N	\N	f	\N
88ca363f-7ca2-4bce-80a8-16fc2fa2732d	YC2025-0232	九龙街道花园路290号	2025天网新建	cat-yuechi-2025	岳池县	106.45294	30.545859	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:1/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.669	2026-04-21 06:42:42.669	\N	\N	\N	\N	f	\N
a34f5e4b-d41c-45bc-b387-e624de8859b9	YC2025-0233	九龙街道花园路东一段8号岳池米粉大门旁	2025天网新建	cat-yuechi-2025	岳池县	106.453371	30.544537	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:2m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.673	2026-04-21 06:42:42.673	\N	\N	\N	\N	f	\N
6698806b-3011-4f61-bbd9-9145d889ae28	YC2025-0234	九龙街道九龙大街号文星小学	2025天网新建	cat-yuechi-2025	岳池县	106.445646	30.53199	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.675	2026-04-21 06:42:42.675	\N	\N	\N	\N	f	\N
5622de84-5bec-4bcd-9949-b0e3c30a91bd	YC2025-0235	九龙街道九龙堰巷号岳中校中门	2025天网新建	cat-yuechi-2025	岳池县	106.444703	30.540777	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.678	2026-04-21 06:42:42.678	\N	\N	\N	\N	f	\N
9de57ec2-e522-45ba-b7e0-029c0fe30f27	YC2025-0236	九龙街道九龙堰村组号	2025天网新建	cat-yuechi-2025	岳池县	106.448851	30.541858	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.7/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.68	2026-04-21 06:42:42.68	\N	\N	\N	\N	f	\N
0edb3f8b-2741-4d49-aa58-c2e239348673	YC2025-0237	九龙街道师范街号	2025天网新建	cat-yuechi-2025	岳池县	106.450719	30.543353	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.6/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.681	2026-04-21 06:42:42.681	\N	\N	\N	\N	f	\N
579e2e64-84c4-4e68-a0fa-a8d595b118e7	YC2025-0238	九龙街道师范街号	2025天网新建	cat-yuechi-2025	岳池县	106.450951	30.543381	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.7/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.683	2026-04-21 06:42:42.683	\N	\N	\N	\N	f	\N
2cebca0b-344f-466b-ac55-eae3fcfee098	YC2025-0239	九龙街道花园路号	2025天网新建	cat-yuechi-2025	岳池县	106.450279	30.543029	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.7/0.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.685	2026-04-21 06:42:42.685	\N	\N	\N	\N	f	\N
2993bab9-962f-486a-9bf3-2c094747fb82	YC2025-0240	九龙街道花园路号	2025天网新建	cat-yuechi-2025	岳池县	106.449141	30.541933	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:0.7/0.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.687	2026-04-21 06:42:42.687	\N	\N	\N	\N	f	\N
39f2b582-68da-4c94-afc3-ba11911cd18a	YC2025-0241	九龙街道光明街号	2025天网新建	cat-yuechi-2025	岳池县	106.44849	30.533959	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:1.2m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.688	2026-04-21 06:42:42.688	\N	\N	\N	\N	f	\N
ab4ee71a-cfec-44f9-a974-f450ffd78d20	YC2025-0242	朝阳街道九龙大街号	2025天网新建	cat-yuechi-2025	岳池县	106.444864	30.527717	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1	2026-04-21 06:42:42.69	2026-04-21 06:42:42.69	\N	\N	\N	\N	f	\N
17466bb5-4061-4478-899f-01af342e1893	YC2025-0243	朝阳街道龙庭御景南--商铺	2025天网新建	cat-yuechi-2025	岳池县	106.459046	30.526406	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1	2026-04-21 06:42:42.692	2026-04-21 06:42:42.692	\N	\N	\N	\N	f	\N
edd0c79a-63f6-4483-98eb-97cec41fbbb6	YC2025-0244	朝阳街道丝绸路与成果路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.458742	30.527148	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3	2026-04-21 06:42:42.694	2026-04-21 06:42:42.694	\N	\N	\N	\N	f	\N
1b22993c-3bf9-4bca-91fa-83aa7b971b26	YC2025-0245	九龙街道丝绸路东一段号	2025天网新建	cat-yuechi-2025	岳池县	106.459705	30.527187	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.696	2026-04-21 06:42:42.696	\N	\N	\N	\N	f	\N
6e1723cb-5c14-4c47-9f60-04f9ae3632ac	YC2025-0246	九龙街道丝绸路-成果路路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.45875	30.52732	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.697	2026-04-21 06:42:42.697	\N	\N	\N	\N	f	\N
e607c323-736d-47f0-8dd9-d03e56384b2c	YC2025-0247	朝阳街道银城大道与成果路丁字路口	2025天网新建	cat-yuechi-2025	岳池县	106.457582	30.519498	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.699	2026-04-21 06:42:42.699	\N	\N	\N	\N	f	\N
17b67cd9-3fce-4cfd-858b-7631a23ab16f	YC2025-0248	街道成果路与银城大道丁字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.458037	30.519762	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x2 | 支臂:1.1/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.701	2026-04-21 06:42:42.701	\N	\N	\N	\N	f	\N
30cd7eff-55d5-46cd-9d15-7c1af9024f5f	YC2025-0249	朝阳街道银城大道与银城中路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.459046	30.518816	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.702	2026-04-21 06:42:42.702	\N	\N	\N	\N	f	\N
c6790bcc-f8f1-45eb-8a94-43feb51f28ca	YC2025-0250	朝阳街道银城大道与银城中路十字路口	2025天网新建	cat-yuechi-2025	岳池县	106.459668	30.518987	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.5/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.704	2026-04-21 06:42:42.704	\N	\N	\N	\N	f	\N
4ce06f85-4b44-4845-b765-81cba04732e4	YC2025-0251	朝阳街道银城中路与银城大道十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.460125	30.519159	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.705	2026-04-21 06:42:42.705	\N	\N	\N	\N	f	\N
223f1376-9534-4574-b42e-c142c4e9f0c7	YC2025-0252	朝阳街道银城中路公园三号1号门旁	2025天网新建	cat-yuechi-2025	岳池县	106.460846	30.519723	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.707	2026-04-21 06:42:42.707	\N	\N	\N	\N	f	\N
63ed32d7-286d-4dfd-887a-3b84d3c95d60	YC2025-0253	朝阳街道成果路与银城大道丁字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.457794	30.519943	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:2.2/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.708	2026-04-21 06:42:42.708	\N	\N	\N	\N	f	\N
d8449c3a-f814-427e-80d4-a5149b1eadf7	YC2025-0254	朝阳街道翔凤学校大门左侧	2025天网新建	cat-yuechi-2025	岳池县	106.461202	30.52206	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1 | 支臂:2.8/1.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.71	2026-04-21 06:42:42.71	\N	\N	\N	\N	f	\N
547d793a-0a95-4670-8396-2f0eb51305c1	YC2025-0255	朝阳街道银城中路与龙凤路十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.461357	30.522777	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.5/2.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.711	2026-04-21 06:42:42.711	\N	\N	\N	\N	f	\N
dca13ad5-9a63-4c62-8a88-e7e219015e11	YC2025-0256	朝阳街道银城中路与龙凤路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.461545	30.522912	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:2/3.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.713	2026-04-21 06:42:42.713	\N	\N	\N	\N	f	\N
15aad2b9-23ac-4bd1-8ad9-d8a5d463ab52	YC2025-0257	朝阳街道龙凤路与银城中路十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.460865	30.523563	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:3/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.714	2026-04-21 06:42:42.714	\N	\N	\N	\N	f	\N
250b4895-8a58-4865-8eef-0f5917eca477	YC2025-0258	朝阳街道银城中路与龙凤路十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.461811	30.523849	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:4/1.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.716	2026-04-21 06:42:42.716	\N	\N	\N	\N	f	\N
ea03337c-3fd1-481b-91b0-73494f978c21	YC2025-0259	朝阳街道银城中路与龙凤路十字路口	2025天网新建	cat-yuechi-2025	岳池县	106.461443	30.523898	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:3/1.7m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.717	2026-04-21 06:42:42.717	\N	\N	\N	\N	f	\N
f92a9d9c-c32c-4fdc-a03e-d81560438c22	YC2025-0260	朝阳街道龙凤路与银城中路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.460964	30.523396	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:3.5/1.7m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.718	2026-04-21 06:42:42.718	\N	\N	\N	\N	f	\N
29ec9707-2fad-4665-bfa0-772c850c0bb0	YC2025-0261	朝阳街道银城大道-健康路南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.454796	30.51913	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:3/0.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.72	2026-04-21 06:42:42.72	\N	\N	\N	\N	f	\N
5b70361d-c401-4934-8f0b-201f26863ee0	YC2025-0262	朝阳街道翔凤大道与银城大道十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.455118	30.520794	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.721	2026-04-21 06:42:42.721	\N	\N	\N	\N	f	\N
7ed97e55-5030-4e65-bd81-7bd4f519b514	YC2025-0263	朝阳街道翔凤大道号	2025天网新建	cat-yuechi-2025	岳池县	106.455341	30.522012	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1	2026-04-21 06:42:42.723	2026-04-21 06:42:42.723	\N	\N	\N	\N	f	\N
412cde8d-2e4e-4d8d-a790-4a52f7dcfaae	YC2025-0264	朝阳街道翔凤大道与翔凤大道十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.456601	30.519391	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.5/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.724	2026-04-21 06:42:42.724	\N	\N	\N	\N	f	\N
9fc091cb-e2cf-4a08-beb4-540869ec8c71	YC2025-0265	朝街道银城大道银城大道-健康路南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.455059	30.519091	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.725	2026-04-21 06:42:42.725	\N	\N	\N	\N	f	\N
4af2c18e-aa34-4095-afad-7f0e35dd291c	YC2025-0266	九龙街道银城中路东段号旁	2025天网新建	cat-yuechi-2025	岳池县	106.446525	30.530907	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.727	2026-04-21 06:42:42.727	\N	\N	\N	\N	f	\N
ab6c68ca-3172-4718-b908-0460746f93a8	YC2025-0267	九龙街道银城中路号	2025天网新建	cat-yuechi-2025	岳池县	106.446829	30.530944	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.728	2026-04-21 06:42:42.728	\N	\N	\N	\N	f	\N
1e1c46c6-e054-4e95-9ea3-e943e0c39723	YC2025-0268	九龙街道翔凤大道-建设路东一段南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.457815	30.534761	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:3m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.73	2026-04-21 06:42:42.73	\N	\N	\N	\N	f	\N
f9879a34-80af-43b7-b44e-80f23a252277	YC2025-0269	九龙街道小东街号	2025天网新建	cat-yuechi-2025	岳池县	106.441822	30.53627	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:1m | 法兰:90° | 箱子:侧面	2026-04-21 06:42:42.731	2026-04-21 06:42:42.731	\N	\N	\N	\N	f	\N
52f5e2aa-c8cf-47b4-a72c-011003a40876	YC2025-0270	九龙街道广岳大道与翔凤大道十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.457506	30.532659	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:2m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.733	2026-04-21 06:42:42.733	\N	\N	\N	\N	f	\N
9d5c114b-563b-4c10-8466-1f74edda5e68	YC2025-0271	九龙街道新风路新风幼儿园	2025天网新建	cat-yuechi-2025	岳池县	106.441753	30.524354	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.734	2026-04-21 06:42:42.734	\N	\N	\N	\N	f	\N
ea924f01-8ed3-40cb-9caf-57bc2736caee	YC2025-0272	朝阳街道综治中心旁	2025天网新建	cat-yuechi-2025	岳池县	106.444554	30.526343	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.735	2026-04-21 06:42:42.735	\N	\N	\N	\N	f	\N
3a65ade8-f027-4662-9387-412ae793b6b5	YC2025-0273	九龙街道九龙大街号	2025天网新建	cat-yuechi-2025	岳池县	106.444691	30.527789	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.737	2026-04-21 06:42:42.737	\N	\N	\N	\N	f	\N
71235818-9d8d-4fa6-9e30-629e3e152d16	YC2025-0274	九龙街道翔凤大道与滨河东路十字路口	2025天网新建	cat-yuechi-2025	岳池县	106.456127	30.524566	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1	2026-04-21 06:42:42.738	2026-04-21 06:42:42.738	\N	\N	\N	\N	f	\N
6c7316b9-e022-4499-9236-bbd45bbb33ba	YC2025-0275	朝阳街道九龙大街号	2025天网新建	cat-yuechi-2025	岳池县	106.444353	30.526403	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1	2026-04-21 06:42:42.74	2026-04-21 06:42:42.74	\N	\N	\N	\N	f	\N
9402110b-46fd-4f81-bc55-7b147351c5b9	YC2025-0276	九龙街道龙湖公园南球机	2025天网新建	cat-yuechi-2025	岳池县	106.479447	30.519225	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.741	2026-04-21 06:42:42.741	\N	\N	\N	\N	f	\N
ce71e884-c0e1-4900-96fc-ffefcd4d88e3	YC2025-0277	九龙街道龙湖公园东球机	2025天网新建	cat-yuechi-2025	岳池县	106.480442	30.521061	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.743	2026-04-21 06:42:42.743	\N	\N	\N	\N	f	\N
df429f3d-2751-49c9-bbe5-7ff51c07a20d	YC2025-0278	九龙街道龙湖东一路-龙湖路南二段北球机	2025天网新建	cat-yuechi-2025	岳池县	106.481114	30.51768	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.744	2026-04-21 06:42:42.744	\N	\N	\N	\N	f	\N
5a4edd1e-9233-4795-9661-a2b8bd54cb91	YC2025-0279	九龙街道龙湖东一路党校球机	2025天网新建	cat-yuechi-2025	岳池县	106.481929	30.520161	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.746	2026-04-21 06:42:42.746	\N	\N	\N	\N	f	\N
7af3815d-3c84-4b2d-a55d-a4f4a1c148d8	YC2025-0280	九龙街道龙湖南路二段-龙湖东路西球机	2025天网新建	cat-yuechi-2025	岳池县	106.480206	30.517146	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.747	2026-04-21 06:42:42.747	\N	\N	\N	\N	f	\N
7acb817c-3c1c-4a1e-a6a9-21fb3220e949	YC2025-0281	九龙街道银城大道-林角大道球机	2025天网新建	cat-yuechi-2025	岳池县	106.484703	30.513532	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.748	2026-04-21 06:42:42.748	\N	\N	\N	\N	f	\N
dd1b0cb3-f5c9-425a-bf65-1780c33dd171	YC2025-0282	九龙街道银城大道-龙藏大道球机	2025天网新建	cat-yuechi-2025	岳池县	106.491217	30.513296	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.75	2026-04-21 06:42:42.75	\N	\N	\N	\N	f	\N
d3ae3fd9-14be-4b86-898f-ef56a207d504	YC2025-0283	九龙街道银城大道-广岳大道球机	2025天网新建	cat-yuechi-2025	岳池县	106.49548	30.515037	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.751	2026-04-21 06:42:42.751	\N	\N	\N	\N	f	\N
6f09d510-ce8f-4ac6-b8f2-72a0ffd94d88	YC2025-0284	朝阳街道银城大道-龙湖东路西球机	2025天网新建	cat-yuechi-2025	岳池县	106.479042	30.513714	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.753	2026-04-21 06:42:42.753	\N	\N	\N	\N	f	\N
740062be-ae3e-4253-bee8-e2f48070cd1c	YC2025-0285	朝阳街道银城大道-龙湖东路东球机	2025天网新建	cat-yuechi-2025	岳池县	106.480868	30.513385	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.754	2026-04-21 06:42:42.754	\N	\N	\N	\N	f	\N
96058c08-0f6c-4f46-9fcb-0e4d6f2e8035	YC2025-0286	朝阳街道龙湖东一路-银城大道北球机	2025天网新建	cat-yuechi-2025	岳池县	106.48034	30.514509	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.755	2026-04-21 06:42:42.755	\N	\N	\N	\N	f	\N
2abec735-798b-457b-9035-de7ee4258f97	YC2025-0287	九龙街道龙湖北路二段-龙湖东一路西球机	2025天网新建	cat-yuechi-2025	岳池县	106.482545	30.523244	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.757	2026-04-21 06:42:42.757	\N	\N	\N	\N	f	\N
2210d9fd-c44a-4656-b51f-7a06e282b2e3	YC2025-0288	九龙街道龙湖东一路-龙湖北二段北球机	2025天网新建	cat-yuechi-2025	岳池县	106.48369	30.523521	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.759	2026-04-21 06:42:42.759	\N	\N	\N	\N	f	\N
213f7b5c-b94a-468d-85c9-b35810fcf434	YC2025-0289	九龙街道龙湖北路二段-土门铺路西球机	2025天网新建	cat-yuechi-2025	岳池县	106.479989	30.52454	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.761	2026-04-21 06:42:42.761	\N	\N	\N	\N	f	\N
72687970-7b2b-43d4-bd69-4b93f7fe99f2	YC2025-0290	九龙街道龙湖东一路-广岳大道南球机	2025天网新建	cat-yuechi-2025	岳池县	106.48513	30.524943	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.762	2026-04-21 06:42:42.762	\N	\N	\N	\N	f	\N
ecca3fef-966d-45a5-b027-8c14275341e9	YC2025-0291	九龙街道龙湖北路二段-龙湖大道东球机	2025天网新建	cat-yuechi-2025	岳池县	106.477623	30.524844	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.763	2026-04-21 06:42:42.763	\N	\N	\N	\N	f	\N
b842cc27-68ee-4793-9633-5edcb11aa263	YC2025-0292	朝阳街道龙湖大道-龙湖南路一段北球机	2025天网新建	cat-yuechi-2025	岳池县	106.4755	30.519061	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.765	2026-04-21 06:42:42.765	\N	\N	\N	\N	f	\N
20d5489a-c652-4000-af4d-869ca9294fc7	YC2025-0293	朝阳街道龙湖南路一段-龙湖大道东球机	2025天网新建	cat-yuechi-2025	岳池县	106.476163	30.517669	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.766	2026-04-21 06:42:42.766	\N	\N	\N	\N	f	\N
37d6a72e-90f6-445b-bacf-08225a4cb4b5	YC2025-0294	朝阳街道龙湖公园廓桥球机	2025天网新建	cat-yuechi-2025	岳池县	106.476291	30.519092	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.768	2026-04-21 06:42:42.768	\N	\N	\N	\N	f	\N
3c0b3e59-eff6-4526-990f-f8ddc7feb415	YC2025-0295	九龙街道龙湖公园西球机	2025天网新建	cat-yuechi-2025	岳池县	106.476886	30.521672	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.769	2026-04-21 06:42:42.769	\N	\N	\N	\N	f	\N
6883ed1e-ae38-4cfd-8d1c-4a3c8e5ef31d	YC2025-0296	九龙街道龙湖公园北球机	2025天网新建	cat-yuechi-2025	岳池县	106.478168	30.522405	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.771	2026-04-21 06:42:42.771	\N	\N	\N	\N	f	\N
0484e603-a994-470b-b4aa-f4b4de50b25d	YC2025-0297	朝阳街道龙湖南路二段中间球机	2025天网新建	cat-yuechi-2025	岳池县	106.478434	30.517292	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.772	2026-04-21 06:42:42.772	\N	\N	\N	\N	f	\N
6afb1bf5-0d37-427f-a797-60a785bd0aa8	YC2025-0298	朝阳街道龙湖大道-龙湖南路二段南球机	2025天网新建	cat-yuechi-2025	岳池县	106.475431	30.517041	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.773	2026-04-21 06:42:42.773	\N	\N	\N	\N	f	\N
0dca5c4e-7ce7-4cb6-ae69-74b3ff734741	YC2025-0299	朝阳街道龙湖观澜东门旁枪	2025天网新建	cat-yuechi-2025	岳池县	106.475738	30.52084	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.775	2026-04-21 06:42:42.775	\N	\N	\N	\N	f	\N
a7230978-c864-441b-a655-e4ebf724c3c4	YC2025-0300	朝阳街道龙湖公园广场	2025天网新建	cat-yuechi-2025	岳池县	106.476102	30.520842	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x4	2026-04-21 06:42:42.776	2026-04-21 06:42:42.776	\N	\N	\N	\N	f	\N
910e0943-120c-48f3-8c77-cacb8a686887	YC2025-0301	朝阳街道龙凤路与花田路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.463721	30.523004	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:2.5/8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.778	2026-04-21 06:42:42.778	\N	\N	\N	\N	f	\N
54bc40f9-100f-4db9-b0ae-9b814da77bb7	YC2025-0302	朝阳街道龙凤路与花田路十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.464085	30.523098	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.6/2.2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.779	2026-04-21 06:42:42.779	\N	\N	\N	\N	f	\N
97aa0ef9-e789-4081-8792-7fcea8eb5244	YC2025-0303	朝阳街道龙凤路与花田路十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.464931	30.523314	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:2.5/0.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.781	2026-04-21 06:42:42.781	\N	\N	\N	\N	f	\N
1c1c6514-67de-41a9-9a87-528969af1bef	YC2025-0304	朝阳街道龙凤路与花田路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.465377	30.522947	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:4/1.3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.782	2026-04-21 06:42:42.782	\N	\N	\N	\N	f	\N
e897087b-b33a-41aa-9291-144d7ea8f19e	YC2025-0305	朝阳街道龙凤路与花田路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.465505	30.522724	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:3/0.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.783	2026-04-21 06:42:42.783	\N	\N	\N	\N	f	\N
1dcc9e44-b591-4fab-a7ec-4f6c0d295de7	YC2025-0306	朝阳街道站前大道与龙凤路十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.467919	30.523499	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x2	2026-04-21 06:42:42.785	2026-04-21 06:42:42.785	\N	\N	\N	\N	f	\N
83b00cd8-1218-48be-a0ef-e6cf0752b6ca	YC2025-0307	朝阳街道站前大道与龙凤路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.468122	30.522571	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1	2026-04-21 06:42:42.786	2026-04-21 06:42:42.786	\N	\N	\N	\N	f	\N
5e6fbf77-3a25-4ffc-a1e5-7abec33722be	YC2025-0308	朝阳街道站前大道与龙凤路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.468406	30.522329	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.788	2026-04-21 06:42:42.788	\N	\N	\N	\N	f	\N
167960b5-e0b5-4840-beff-f3e4453683e9	YC2025-0309	朝阳街道香水湾东门旁	2025天网新建	cat-yuechi-2025	岳池县	106.471867	30.522627	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.789	2026-04-21 06:42:42.789	\N	\N	\N	\N	f	\N
5f94d8de-6959-49c4-b7e9-1f6557fdef90	YC2025-0310	朝阳街道御府东侧小区	2025天网新建	cat-yuechi-2025	岳池县	106.472194	30.525028	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.79	2026-04-21 06:42:42.79	\N	\N	\N	\N	f	\N
6c0f970b-266a-47f6-99d9-340374efe66d	YC2025-0311	朝阳街道香水湾东侧大门对面桥头旁	2025天网新建	cat-yuechi-2025	岳池县	106.472158	30.522602	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.792	2026-04-21 06:42:42.792	\N	\N	\N	\N	f	\N
d80ad5e8-c8a5-4b1a-969f-31f935d04498	YC2025-0312	朝阳街道站前大道与龙凤路十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.466737	30.522732	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.793	2026-04-21 06:42:42.793	\N	\N	\N	\N	f	\N
80d4feeb-a1ff-4513-b604-907e84579292	YC2025-0313	朝阳街道站前大道与龙凤路十字路口西侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.466969	30.522518	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.794	2026-04-21 06:42:42.794	\N	\N	\N	\N	f	\N
aa1af8d2-54d5-4f07-be27-001c5080365d	YC2025-0314	朝阳街道站前大道与龙凤路十字路口南侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.467301	30.521809	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.796	2026-04-21 06:42:42.796	\N	\N	\N	\N	f	\N
0f02a760-b511-4410-8e67-0c3c93c8ef58	YC2025-0315	朝阳街道站前大道与龙凤路十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.467486	30.523161	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1	2026-04-21 06:42:42.797	2026-04-21 06:42:42.797	\N	\N	\N	\N	f	\N
7d61b444-8c6d-4952-8a16-54a24d93acfe	YC2025-0316	朝阳街道站前大道与龙凤路十字路口南侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.467728	30.522102	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1	2026-04-21 06:42:42.799	2026-04-21 06:42:42.799	\N	\N	\N	\N	f	\N
e9133158-f33a-4e6d-8e11-7e6fe59a040f	YC2025-0317	朝阳街道站前大道与银城大道十字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.465836	30.516994	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.5/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.8	2026-04-21 06:42:42.8	\N	\N	\N	\N	f	\N
e64e2e44-9c6d-46c7-aebc-794aa06689be	YC2025-0318	朝阳街道站前大道延升段球机	2025天网新建	cat-yuechi-2025	岳池县	106.466041	30.515224	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.802	2026-04-21 06:42:42.802	\N	\N	\N	\N	f	\N
4a3173bd-822d-4482-80f6-edca0dba334c	YC2025-0319	朝阳街道站前大道与银城大道十字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.466556	30.517386	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.803	2026-04-21 06:42:42.803	\N	\N	\N	\N	f	\N
5e960024-73f6-4de7-b063-dc04cb9a81ba	YC2025-0320	朝阳街道银城大道-站前大道东球机	2025天网新建	cat-yuechi-2025	岳池县	106.467361	30.516122	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.804	2026-04-21 06:42:42.804	\N	\N	\N	\N	f	\N
a52ab81a-b736-4f1a-b66a-c246efa6b968	YC2025-0321	朝阳街道银城大道-龙湖西路西球机	2025天网新建	cat-yuechi-2025	岳池县	106.469905	30.515449	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.806	2026-04-21 06:42:42.806	\N	\N	\N	\N	f	\N
0024c596-d3d1-437a-9fb9-104e693bcb81	YC2025-0322	九龙街道龙湖西路-银城大道北球机	2025天网新建	cat-yuechi-2025	岳池县	106.471006	30.515722	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.808	2026-04-21 06:42:42.808	\N	\N	\N	\N	f	\N
680cfcfe-3204-4032-a15f-7a1567f89fbd	YC2025-0323	朝阳街道站前大道与银城大道十字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.466855	30.517155	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:3/0.6m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.809	2026-04-21 06:42:42.809	\N	\N	\N	\N	f	\N
d60b62f1-5123-473d-81bd-7090f4aa9d44	YC2025-0324	朝阳街道银城大道-龙湖西路东球机	2025天网新建	cat-yuechi-2025	岳池县	106.471522	30.514513	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.81	2026-04-21 06:42:42.81	\N	\N	\N	\N	f	\N
2debc032-0833-4bb1-9c9d-02c70ec8246d	YC2025-0325	朝阳街道银城大道-龙湖大道西球机	2025天网新建	cat-yuechi-2025	岳池县	106.473688	30.514087	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.812	2026-04-21 06:42:42.812	\N	\N	\N	\N	f	\N
5d1acb47-1166-4d1f-b177-594c3cd4b89e	YC2025-0326	朝阳街道龙湖大道-银城大道北球机	2025天网新建	cat-yuechi-2025	岳池县	106.474746	30.514702	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.813	2026-04-21 06:42:42.813	\N	\N	\N	\N	f	\N
5f63f446-fa36-4209-bb6b-d5d5212eb5d6	YC2025-0327	朝阳街道银城大道-龙湖大道东东	2025天网新建	cat-yuechi-2025	岳池县	106.47597	30.513457	\N	OFFLINE	\N	\N	\N	\N		2026-04-21 06:42:42.814	2026-04-21 06:42:42.814	\N	\N	\N	\N	f	\N
b5eedf6e-5bdf-4f81-88fb-6402d5aeeb39	YC2025-0328	一朝阳街道站前大道延升段球机	2025天网新建	cat-yuechi-2025	岳池县	106.46327	30.510161	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.816	2026-04-21 06:42:42.816	\N	\N	\N	\N	f	\N
181e363c-5bfe-4405-9b6e-0270f5e3e8e4	YC2025-0329	朝阳街道站前大道延升段球机	2025天网新建	cat-yuechi-2025	岳池县	106.464087	30.512188	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.817	2026-04-21 06:42:42.817	\N	\N	\N	\N	f	\N
826acabb-b4a1-4f11-8c75-05dce3e7d000	YC2025-0330	朝阳街道站前大道延升段	2025天网新建	cat-yuechi-2025	岳池县	106.464908	30.513138	\N	OFFLINE	\N	\N	\N	\N		2026-04-21 06:42:42.818	2026-04-21 06:42:42.818	\N	\N	\N	\N	f	\N
8f1e5890-0dac-472d-814b-7b0c5a99525f	YC2025-0331	朝阳街道站前大道延升段球机	2025天网新建	cat-yuechi-2025	岳池县	106.465241	30.514284	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.82	2026-04-21 06:42:42.82	\N	\N	\N	\N	f	\N
097bdfb7-2e48-4c43-8538-05b7c96c8cd8	YC2025-0332	朝阳街道银城大道与花田路丁字路口西侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.463609	30.517809	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.6/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.821	2026-04-21 06:42:42.821	\N	\N	\N	\N	f	\N
b569ae0b-da72-4be3-a08c-e99dee084102	YC2025-0333	朝阳街道银城大道与花田路丁字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.464416	30.517532	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.6/1.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.823	2026-04-21 06:42:42.823	\N	\N	\N	\N	f	\N
8b47f94c-c570-4721-ab9a-5bff08e62a26	YC2025-0334	朝阳街道花田路与银城大道丁字路口北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.463968	30.517968	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.8/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.824	2026-04-21 06:42:42.824	\N	\N	\N	\N	f	\N
f9212045-86fa-4c35-87f2-ecdcd0508bcd	YC2025-0335	朝阳街道花田路与银城大道丁字路口北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.464189	30.518227	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:1.8/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.826	2026-04-21 06:42:42.826	\N	\N	\N	\N	f	\N
1275de94-77d3-4b9a-9740-03942c0a3279	YC2025-0336	九龙街道银城南路岳一中左侧	2025天网新建	cat-yuechi-2025	岳池县	106.433536	30.52827	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.827	2026-04-21 06:42:42.827	\N	\N	\N	\N	f	\N
0a22c08e-ecac-4a54-bd9b-0f9535be5db4	YC2025-0337	九龙街道银城南路号	2025天网新建	cat-yuechi-2025	岳池县	106.434925	30.528521	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.829	2026-04-21 06:42:42.829	\N	\N	\N	\N	f	\N
7bc58894-f8eb-4397-8903-a5b65f6fd04f	YC2025-0338	九龙街道凤山西路下段-银城南路北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.434522	30.529325	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.83	2026-04-21 06:42:42.83	\N	\N	\N	\N	f	\N
6198d0ce-d598-47c0-9bc4-31227f08778b	YC2025-0339	九龙街道凤山西路下段北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.434343	30.529426	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.831	2026-04-21 06:42:42.831	\N	\N	\N	\N	f	\N
c76c52dd-af71-4ade-9814-011dff636c10	YC2025-0340	九龙街道城西锦苑球机	2025天网新建	cat-yuechi-2025	岳池县	106.434224	30.530052	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.833	2026-04-21 06:42:42.833	\N	\N	\N	\N	f	\N
c76c87fe-dca7-4b7a-adaf-576554b44a39	YC2025-0341	九龙街道北街延升段-凤山西路上段东侧北侧	2025天网新建	cat-yuechi-2025	岳池县	106.434878	30.53886	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.834	2026-04-21 06:42:42.834	\N	\N	\N	\N	f	\N
811af60e-1a13-44ea-b6b9-ebad6b1e3a28	YC2025-0342	九龙街道东外街号岳中校左侧	2025天网新建	cat-yuechi-2025	岳池县	106.442653	30.53919	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.836	2026-04-21 06:42:42.836	\N	\N	\N	\N	f	\N
fb837eb3-f162-4578-bcac-137f926b0b04	YC2025-0343	九龙街道东外街号岳中校右侧	2025天网新建	cat-yuechi-2025	岳池县	106.443436	30.539391	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.837	2026-04-21 06:42:42.837	\N	\N	\N	\N	f	\N
cf225b09-d47a-49c8-b6c3-56d2c8f4ddac	YC2025-0344	九龙街道北街幼儿园左侧	2025天网新建	cat-yuechi-2025	岳池县	106.434056	30.540134	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:1.5/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.838	2026-04-21 06:42:42.838	\N	\N	\N	\N	f	\N
bdd316f6-74b0-49db-a552-239bc69d277b	YC2025-0345	九龙街道北街延升段-凤山西路上段东侧南侧	2025天网新建	cat-yuechi-2025	岳池县	106.434886	30.53869	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:1.5/2.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.84	2026-04-21 06:42:42.84	\N	\N	\N	\N	f	\N
0a29664b-5c95-42da-abd6-d894cc342d6c	YC2025-0346	九龙街道环城东路号南街小学	2025天网新建	cat-yuechi-2025	岳池县	106.439583	30.531132	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.841	2026-04-21 06:42:42.841	\N	\N	\N	\N	f	\N
5c150818-241f-41ce-b9bd-0165bf51522c	YC2025-0347	九龙街道岳一中北门左侧	2025天网新建	cat-yuechi-2025	岳池县	106.43402	30.531234	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.843	2026-04-21 06:42:42.843	\N	\N	\N	\N	f	\N
252f3ff9-c648-4556-a4d5-74fea8c997f7	YC2025-0348	九龙街道大西街号岳池县师范附属小学	2025天网新建	cat-yuechi-2025	岳池县	106.437587	30.53366	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.844	2026-04-21 06:42:42.844	\N	\N	\N	\N	f	\N
15a49388-fd50-401d-a27e-0b583594443d	YC2025-0349	九龙街道中南街城关中学	2025天网新建	cat-yuechi-2025	岳池县	106.43871	30.535209	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2m	2026-04-21 06:42:42.845	2026-04-21 06:42:42.845	\N	\N	\N	\N	f	\N
60b25275-9352-404b-b120-ae214de217cb	YC2025-0350	九龙街道凤鸣街号岳池县幼儿园	2025天网新建	cat-yuechi-2025	岳池县	106.440779	30.536087	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.847	2026-04-21 06:42:42.847	\N	\N	\N	\N	f	\N
9f96489b-c668-4099-a258-7523c2a77280	YC2025-0351	九龙街道凤山西路中段球机	2025天网新建	cat-yuechi-2025	岳池县	106.434032	30.537127	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1 | 支臂:4m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.848	2026-04-21 06:42:42.848	\N	\N	\N	\N	f	\N
2d4c46a8-0c7c-4aad-8f1b-0d31c9400de4	YC2025-0352	街道凤山西路中段-大西街北侧以东	2025天网新建	cat-yuechi-2025	岳池县	106.434164	30.53462	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2 | 支臂:2.5m | 法兰:90° | 箱子:正面	2026-04-21 06:42:42.85	2026-04-21 06:42:42.85	\N	\N	\N	\N	f	\N
798d6ce7-9e82-429f-963c-fee0c5444935	YC2025-0353	街道凤山西路中段-大西街北侧以西	2025天网新建	cat-yuechi-2025	岳池县	106.43405	30.534411	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.8/2m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.851	2026-04-21 06:42:42.851	\N	\N	\N	\N	f	\N
36224daf-a14e-42db-acb2-fb8bcd443873	YC2025-0354	朝阳街道银城大道与银城中路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.460645	30.518309	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.6/0.3/0.3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.852	2026-04-21 06:42:42.852	\N	\N	\N	\N	f	\N
76e64f84-d0d5-49a0-ba64-a3f9526e02e2	YC2025-0355	朝阳街道银城大道公园三号13号门市	2025天网新建	cat-yuechi-2025	岳池县	106.461462	30.518595	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:3.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.854	2026-04-21 06:42:42.854	\N	\N	\N	\N	f	\N
080364e4-7da5-43e8-8bf5-0238e4f4a890	YC2025-0356	朝阳街道银城大道与银城中路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.460674	30.51874	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x1+枪机x1 | 支臂:0.6/1m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.855	2026-04-21 06:42:42.855	\N	\N	\N	\N	f	\N
15a30dd7-afac-42c3-a4a9-c60cb7c51f7c	YC2025-0357	朝阳街道龙凤路与银城中路十字路口东侧以南	2025天网新建	cat-yuechi-2025	岳池县	106.462005	30.523202	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2 | 支臂:3.5m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.857	2026-04-21 06:42:42.857	\N	\N	\N	\N	f	\N
ad043734-fd27-474e-95b2-3a5a70af1c15	YC2025-0358	朝阳街道龙凤路与银城中路十字路口东侧以北	2025天网新建	cat-yuechi-2025	岳池县	106.462131	30.523431	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x3 | 支臂:4/1.8m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.858	2026-04-21 06:42:42.858	\N	\N	\N	\N	f	\N
35008331-2404-45d3-9d0b-a1111ccce553	YC2025-0359	朝阳街道健康路移民学校右侧	2025天网新建	cat-yuechi-2025	岳池县	106.454242	30.516602	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1 | 支臂:0.5/3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.86	2026-04-21 06:42:42.86	\N	\N	\N	\N	f	\N
5dec5f07-ff94-4c19-a6e1-163cdce982c6	YC2025-0360	朝阳街道健康路益民职业技术学校	2025天网新建	cat-yuechi-2025	岳池县	106.454447	30.517238	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1 | 支臂:3m | 法兰:180° | 箱子:正面	2026-04-21 06:42:42.861	2026-04-21 06:42:42.861	\N	\N	\N	\N	f	\N
400eddbc-11a6-48fd-bade-9324a57f1168	YC2025-0361	白庙镇白杨路号球机	2025天网新建	cat-yuechi-2025	岳池县	106.362292	30.541134	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.862	2026-04-21 06:42:42.862	\N	\N	\N	\N	f	\N
9ddd3ce2-791b-466e-a6e7-5584fd888a39	YC2025-0362	白庙镇白玉街号球机	2025天网新建	cat-yuechi-2025	岳池县	106.364371	30.540405	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.864	2026-04-21 06:42:42.864	\N	\N	\N	\N	f	\N
8e5e677a-0c16-4a6e-83a4-5b796fa97724	YC2025-0363	白庙镇白玉路号球机	2025天网新建	cat-yuechi-2025	岳池县	106.365091	30.540961	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.865	2026-04-21 06:42:42.865	\N	\N	\N	\N	f	\N
5c352a7d-56b2-4a64-b207-aa42694a1d55	YC2025-0364	白庙镇便民服务中心旁球机	2025天网新建	cat-yuechi-2025	岳池县	106.366153	30.539157	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.867	2026-04-21 06:42:42.867	\N	\N	\N	\N	f	\N
5a09d6d5-a622-4544-95b7-8cc6a970cfac	YC2025-0365	石垭镇中学右侧	2025天网新建	cat-yuechi-2025	岳池县	106.500576	30.473382	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.869	2026-04-21 06:42:42.869	\N	\N	\N	\N	f	\N
9ac2d72a-59b6-4f35-a3f4-952c0907e9ee	YC2025-0366	石垭镇中学左侧	2025天网新建	cat-yuechi-2025	岳池县	106.499972	30.473468	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.87	2026-04-21 06:42:42.87	\N	\N	\N	\N	f	\N
b9e2c903-f551-4443-aafb-6ee05002a2f6	YC2025-0367	石垭镇岳池至石垭	2025天网新建	cat-yuechi-2025	岳池县	106.491448	30.47489	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.871	2026-04-21 06:42:42.871	\N	\N	\N	\N	f	\N
3b980501-39b7-4e4b-bc5f-12a227d106f7	YC2025-0368	坪滩镇坪滩小学河边	2025天网新建	cat-yuechi-2025	岳池县	106.204719	30.486517	\N	OFFLINE	\N	\N	\N	\N		2026-04-21 06:42:42.873	2026-04-21 06:42:42.873	\N	\N	\N	\N	f	\N
7e734cad-3dcd-496e-9a90-71d8f5da9873	YC2025-0369	石垭镇石垭至岳池	2025天网新建	cat-yuechi-2025	岳池县	106.491678	30.47484	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.874	2026-04-21 06:42:42.874	\N	\N	\N	\N	f	\N
f9cf8add-981c-46b1-9381-4c6f470a1c91	YC2025-0370	石垭镇红庙玉屏山村号	2025天网新建	cat-yuechi-2025	岳池县	106.539626	30.479276	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.876	2026-04-21 06:42:42.876	\N	\N	\N	\N	f	\N
99b3fa54-7620-48f5-8e44-24627c42f7bc	YC2025-0371	石垭镇红庙玉屏山村组号	2025天网新建	cat-yuechi-2025	岳池县	106.538902	30.478718	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.877	2026-04-21 06:42:42.877	\N	\N	\N	\N	f	\N
9720fe0c-a91b-41f6-940d-4b119e088f4b	YC2025-0372	岳池县坪滩镇马家沟村组	2025天网新建	cat-yuechi-2025	岳池县	106.207022	30.486822	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.878	2026-04-21 06:42:42.878	\N	\N	\N	\N	f	\N
fb5d6ec7-3fa3-41b5-aea4-c762c3ddf96b	YC2025-0373	岳池县坪滩镇学堂街号	2025天网新建	cat-yuechi-2025	岳池县	106.20746	30.48954	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.88	2026-04-21 06:42:42.88	\N	\N	\N	\N	f	\N
e95237ac-6951-4be6-bcb8-8c2f79230814	YC2025-0374	岳池县坪滩镇学堂街号	2025天网新建	cat-yuechi-2025	岳池县	106.208013	30.490175	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.881	2026-04-21 06:42:42.881	\N	\N	\N	\N	f	\N
9a047f9d-d2ae-43d8-9802-1c93abcd9e73	YC2025-0375	坪滩镇广场东街号球机	2025天网新建	cat-yuechi-2025	岳池县	106.203865	30.492136	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.885	2026-04-21 06:42:42.885	\N	\N	\N	\N	f	\N
9b332741-0a7e-462a-831f-69381ebe726f	YC2025-0376	岳池县坪滩镇广场街号	2025天网新建	cat-yuechi-2025	岳池县	106.203251	30.492538	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.887	2026-04-21 06:42:42.887	\N	\N	\N	\N	f	\N
d360d95f-144d-4f5c-90f5-9ca1e9888f07	YC2025-0377	岳池县坪滩镇越江路客运站	2025天网新建	cat-yuechi-2025	岳池县	106.207793	30.493095	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.893	2026-04-21 06:42:42.893	\N	\N	\N	\N	f	\N
e94a96e7-0eae-4b41-9c96-e4d372294cf9	YC2025-0378	岳池县坪滩镇财富广场	2025天网新建	cat-yuechi-2025	岳池县	106.204947	30.490358	\N	OFFLINE	\N	\N	\N	\N		2026-04-21 06:42:42.895	2026-04-21 06:42:42.895	\N	\N	\N	\N	f	\N
70ebac56-09d5-48c1-b646-859fd12738a8	YC2025-0379	九龙街道龙湖南路一段-龙湖大道西球机	2025天网新建	cat-yuechi-2025	岳池县	106.474107	30.518377	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.897	2026-04-21 06:42:42.897	\N	\N	\N	\N	f	\N
b2e891a8-c816-4a5f-b540-d791c4936acb	YC2025-0380	九龙街道龙湖南路一段-龙湖西路西球机	2025天网新建	cat-yuechi-2025	岳池县	106.470669	30.519128	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.899	2026-04-21 06:42:42.899	\N	\N	\N	\N	f	\N
4f52df94-c93c-42f1-a3f5-a3e48ac4f477	YC2025-0381	九龙街道龙湖南路一段-站前大道东球机	2025天网新建	cat-yuechi-2025	岳池县	106.467903	30.519342	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.901	2026-04-21 06:42:42.901	\N	\N	\N	\N	f	\N
2b1e817d-a8bb-4f61-b792-7983846a5363	YC2025-0382	岳池县九龙街道摩根时代大厦高位	2025天网新建	cat-yuechi-2025	岳池县	106.467778	30.522291	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.903	2026-04-21 06:42:42.903	\N	\N	\N	\N	f	\N
d3cc2380-aa03-4804-b068-4ccfea1adb0e	YC2025-0383	朝阳街道龙湖观澜西门对面	2025天网新建	cat-yuechi-2025	岳池县	106.475053	30.521553	\N	OFFLINE	\N	\N	\N	\N	相机:双摄x1+枪球x1	2026-04-21 06:42:42.905	2026-04-21 06:42:42.905	\N	\N	\N	\N	f	\N
14bb53a4-73c9-4b9b-9094-4eaeb3da89d0	YC2025-0385	石垭镇新马路下字路口	2025天网新建	cat-yuechi-2025	岳池县	106.497015	30.471856	\N	OFFLINE	\N	\N	\N	\N	相机:枪机x2	2026-04-21 06:42:42.909	2026-04-21 06:42:42.909	\N	\N	\N	\N	f	\N
9836fa98-30e5-4c9a-9550-1e59b92e850a	YC2025-0386	石垭镇兴华街中段号	2025天网新建	cat-yuechi-2025	岳池县	106.497695	30.469173	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.911	2026-04-21 06:42:42.911	\N	\N	\N	\N	f	\N
744d1904-26f3-4a9c-be20-bdd522c3e383	YC2025-0387	石垭镇车站街号球机	2025天网新建	cat-yuechi-2025	岳池县	106.497805	30.470258	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.913	2026-04-21 06:42:42.913	\N	\N	\N	\N	f	\N
bee693e6-e129-4417-9436-e4d619d9caed	YC2025-0388	岳池县石垭镇正街号	2025天网新建	cat-yuechi-2025	岳池县	106.498728	30.467919	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.915	2026-04-21 06:42:42.915	\N	\N	\N	\N	f	\N
fc9e4fc2-1e92-40a9-a989-6e44bfc40d0f	YC2025-0389	石垭镇正街号	2025天网新建	cat-yuechi-2025	岳池县	106.498811	30.468477	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.917	2026-04-21 06:42:42.917	\N	\N	\N	\N	f	\N
d57a2417-5dd0-434e-a889-5db4c89bde0d	YC2025-0390	石垭镇东方文化武术学校	2025天网新建	cat-yuechi-2025	岳池县	106.484185	30.481888	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.92	2026-04-21 06:42:42.92	\N	\N	\N	\N	f	\N
882a97a8-0905-4360-96cc-151207bf60e9	YC2025-0391	石垭镇马路街东段号	2025天网新建	cat-yuechi-2025	岳池县	106.499214	30.468791	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.924	2026-04-21 06:42:42.924	\N	\N	\N	\N	f	\N
c0705410-a543-45c8-9e1a-11e68fb4611d	YC2025-0392	石垭镇乡义巷号壁杆	2025天网新建	cat-yuechi-2025	岳池县	106.499273	30.4677	\N	OFFLINE	\N	\N	\N	\N	相机:球机x1	2026-04-21 06:42:42.926	2026-04-21 06:42:42.926	\N	\N	\N	\N	f	\N
a4eb3732-cf39-4ca6-b59d-59f5348bd592	YC2025-0393	石垭镇马路街东段号	2025天网新建	cat-yuechi-2025	岳池县	106.499291	30.468611	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.927	2026-04-21 06:42:42.927	\N	\N	\N	\N	f	\N
384e0c57-c3e7-4a61-8e3b-cf44f5eeae9e	YC2025-0394	石垭镇马路街南段号	2025天网新建	cat-yuechi-2025	岳池县	106.499967	30.467758	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.93	2026-04-21 06:42:42.93	\N	\N	\N	\N	f	\N
42408577-78bb-414b-9720-7e9dc8c15cd3	YC2025-0395	石垭镇马路街东段号	2025天网新建	cat-yuechi-2025	岳池县	106.502086	30.468819	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.932	2026-04-21 06:42:42.932	\N	\N	\N	\N	f	\N
c8516b3a-b5e1-46bc-88b7-c020a4e56fce	YC2025-0396	石垭镇下街号	2025天网新建	cat-yuechi-2025	岳池县	106.493963	30.464738	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.934	2026-04-21 06:42:42.934	\N	\N	\N	\N	f	\N
ad37cc15-f5e1-4615-8a99-f9959107eb9a	YC2025-0397	石垭镇希望街石垭小学左侧	2025天网新建	cat-yuechi-2025	岳池县	106.493467	30.466125	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.936	2026-04-21 06:42:42.936	\N	\N	\N	\N	f	\N
58649004-5e31-4019-8bdd-2a261c9b5e62	YC2025-0398	石垭镇兴华街下段号	2025天网新建	cat-yuechi-2025	岳池县	106.495059	30.466451	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.937	2026-04-21 06:42:42.937	\N	\N	\N	\N	f	\N
7e51be5d-df20-44e7-b746-728bc7ee788f	YC2025-0399	石垭镇兴华街号	2025天网新建	cat-yuechi-2025	岳池县	106.495271	30.46695	\N	OFFLINE	\N	\N	\N	\N	相机:枪球x2	2026-04-21 06:42:42.939	2026-04-21 06:42:42.939	\N	\N	\N	\N	f	\N
\.


--
-- Data for Name: inventory_items; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.inventory_items (id, code, name, category, specification, unit, stock_qty, min_qty, price, location, remark, is_active, created_at, updated_at) FROM stdin;
a97a8e98-5579-4fc9-ba65-3b55ae3a2545	SP-001	网络摄像头	摄像头	200万像素	台	10	3	299	库房A	\N	t	2026-04-18 18:54:42.02	2026-04-18 18:54:42.02
9b002cef-31dd-43d2-8bd6-f1298fbfe3f9	SP-002	网线	线缆	超五类 305m/箱	箱	4	2	450	库房A	\N	t	2026-04-18 18:54:42.285	2026-04-19 09:53:41.693
\.


--
-- Data for Name: inventory_transactions; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.inventory_transactions (id, item_id, type, quantity, before_qty, after_qty, operator_id, technician_id, ticket_id, remark, created_at, serial_no) FROM stdin;
16b4c3ae-4680-4b59-a35d-797e955483fb	9b002cef-31dd-43d2-8bd6-f1298fbfe3f9	TRANSFER_OUT	2	5	3	6ad02c6f-5853-44e6-af45-898bfbdfcea1	\N	\N	调出至东区现场	2026-04-18 19:05:30.908	\N
33726ba5-4892-4488-a772-84dd2ebe8764	9b002cef-31dd-43d2-8bd6-f1298fbfe3f9	TRANSFER_IN	2	3	5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	\N	\N	从库房A调入	2026-04-18 19:05:37.754	\N
4d2a7a41-bb4e-448f-b1eb-2d868facd568	9b002cef-31dd-43d2-8bd6-f1298fbfe3f9	INBOUND	1	5	6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	\N	\N	测试序列号入库	2026-04-18 19:08:37.663	SN-TEST-001
4958d529-a49a-4d79-ac69-ee4d6bb2b02b	9b002cef-31dd-43d2-8bd6-f1298fbfe3f9	OUTBOUND	1	5	4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	\N	审批出库	2026-04-19 09:53:41.696	\N
c11b5f6d-68fd-4e64-ad36-73a346b9ba0e	9b002cef-31dd-43d2-8bd6-f1298fbfe3f9	OUTBOUND	1	6	5	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	技术员领用	2026-04-19 09:33:57.774	\N
\.


--
-- Data for Name: inventory_transfers; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.inventory_transfers (id, item_id, quantity, from_location, to_location, to_user_id, status, reason, requester_id, approver_id, approved_at, completed_at, remark, created_at, updated_at) FROM stdin;
eecaa339-8727-49b4-aeef-2cd8a85df60c	9b002cef-31dd-43d2-8bd6-f1298fbfe3f9	2	库房A	东区现场	\N	COMPLETED	现场维修需要	6ad02c6f-5853-44e6-af45-898bfbdfcea1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	2026-04-18 19:05:30.91	2026-04-18 19:05:37.755	\N	2026-04-18 19:04:19.31	2026-04-18 19:05:37.756
\.


--
-- Data for Name: operation_logs; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.operation_logs (id, ticket_id, user_id, action, old_value, new_value, remark, ip_address, created_at) FROM stdin;
eb9bc39a-d457-409f-a1ff-560ad51bb1b8	188c7d55-2ea0-497d-8c46-c2660eb6bccf	6ad02c6f-5853-44e6-af45-898bfbdfcea1	create	\N	{"status":"PENDING","priority":"NORMAL","type":"FAULT_REPAIR"}	\N	\N	2026-04-17 15:16:12.212
6cf56308-db1f-4375-a3b8-68b03623aa7f	188c7d55-2ea0-497d-8c46-c2660eb6bccf	6ad02c6f-5853-44e6-af45-898bfbdfcea1	assign	\N	ASSIGNED	指派给 张三	\N	2026-04-17 15:18:22.176
fbd48ed2-7eef-486f-a8e8-5e530a3486a4	89d2a3aa-5007-4457-b832-90c6f6c16fcb	6ad02c6f-5853-44e6-af45-898bfbdfcea1	create	\N	{"status":"PENDING","priority":"NORMAL","type":"NEW_BUILD"}	\N	\N	2026-04-17 15:19:44.013
26dcf3ce-e1b0-48e5-be99-ffff6a9aa2ec	4ddce7a3-b1a7-4fbf-95c1-b5be0b31bea9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	assign	\N	ASSIGNED	指派给 张三	\N	2026-04-17 15:20:04.837
1e5b0928-4e94-4dcd-b634-0902e891e954	89d2a3aa-5007-4457-b832-90c6f6c16fcb	6ad02c6f-5853-44e6-af45-898bfbdfcea1	assign	\N	ASSIGNED	指派给 张三	\N	2026-04-17 15:20:24.727
87175d1d-90b0-4127-ad47-7d18e3c6400f	5d719c72-f338-4e04-bd9f-bbf843b4d81b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	create	\N	{"status":"PENDING","priority":"NORMAL","type":"FAULT_REPAIR"}	\N	\N	2026-04-17 16:04:15.37
0df3f86e-cafd-476a-919a-6f97c78c88fa	a65dc81a-a4c2-418a-aace-a31bde9583fa	6ad02c6f-5853-44e6-af45-898bfbdfcea1	create	\N	{"status":"PENDING","priority":"NORMAL","type":"NEW_BUILD"}	\N	\N	2026-04-17 16:04:28.298
0063878f-2885-4dac-8c1a-679b11eed043	6f973da4-3fd2-427f-bba5-778e43fd5bb8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	create	\N	{"status":"PENDING","priority":"NORMAL","type":"FAULT_REPAIR"}	\N	\N	2026-04-18 23:36:46.899
91af8dad-8b6e-4cfb-9740-1da9dbf94580	6f973da4-3fd2-427f-bba5-778e43fd5bb8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	assign	\N	ASSIGNED	指派给 符浩	\N	2026-04-18 23:37:17.047
650dcfe8-3016-4f3a-8862-aa56e589e0a1	02ee5c27-95ad-43b7-b8f3-db4f525f34a9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	close	PENDING_REVIEW	CLOSED	\N	\N	2026-04-19 10:29:20.35
24c7f77f-ac6f-4f20-8c82-f55eeed2ac03	c387ec68-8933-42bb-a646-99f0cb78e1c1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	close	PENDING_REVIEW	CLOSED	\N	\N	2026-04-19 10:29:20.61
08c92d5a-c710-48dc-bef2-b0f0579a4d36	d7ebf0dd-85a8-46ac-b329-8f4dc0728725	6ad02c6f-5853-44e6-af45-898bfbdfcea1	close	PENDING_REVIEW	CLOSED	\N	\N	2026-04-19 10:29:39.19
63c7ab13-913d-4d21-aa43-683954d1089d	6844a353-39d7-47e1-946d-11facaee9457	6ad02c6f-5853-44e6-af45-898bfbdfcea1	create	\N	{"status":"PENDING","priority":"NORMAL","type":"FAULT_REPAIR"}	\N	\N	2026-04-20 06:44:01.235
d65e25b0-eae9-4f08-8ff5-d29701ccdcf6	a65dc81a-a4c2-418a-aace-a31bde9583fa	6ad02c6f-5853-44e6-af45-898bfbdfcea1	close	PENDING_REVIEW	CLOSED	\N	\N	2026-04-20 07:09:59.096
047a3c8a-8540-4a6e-8e0a-05e8e48950b3	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	claim	PENDING	ASSIGNED	自主接单	\N	2026-04-17 17:43:41.497
1add495a-7825-4bd4-839b-642499bb54a6	5d719c72-f338-4e04-bd9f-bbf843b4d81b	aa62bac0-30e3-4e06-9881-340248455f4d	claim	PENDING	ASSIGNED	自主接单	\N	2026-04-17 17:45:32.852
0e24dc8a-7a5f-4c15-9b3c-aabcb3edee93	5d719c72-f338-4e04-bd9f-bbf843b4d81b	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	IN_PROGRESS	\N	\N	2026-04-17 17:45:36.471
9b76a1f2-5285-4388-8cc4-07d56c29114b	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-17 17:56:46.95
0e044d89-0921-4874-8b61-91c0cd093ab3	188c7d55-2ea0-497d-8c46-c2660eb6bccf	6ad02c6f-5853-44e6-af45-898bfbdfcea1	start	ASSIGNED	IN_PROGRESS	\N	\N	2026-04-17 15:18:34.793
6108ce26-ef91-4a15-a96f-dbe3509fef0e	89d2a3aa-5007-4457-b832-90c6f6c16fcb	6ad02c6f-5853-44e6-af45-898bfbdfcea1	start	ASSIGNED	IN_PROGRESS	\N	\N	2026-04-17 15:20:37.829
843ffa3e-5310-4483-9f58-f056702f733b	89d2a3aa-5007-4457-b832-90c6f6c16fcb	6ad02c6f-5853-44e6-af45-898bfbdfcea1	step1_complete	\N	{"step":1}	\N	\N	2026-04-17 15:21:22.292
36fa1699-f858-4849-b76c-7c79b6b2bae8	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-17 17:56:49.981
247d35b0-6477-4342-85d1-4e80c897dd62	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-17 18:03:23.228
3a5ef475-e241-44f2-bf9b-42a463224f91	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-17 18:04:53.472
54d31d00-5985-4d84-a84f-1fd4695a8c6c	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-17 18:06:05.791
441e6a84-89e4-4f2f-89c7-5d416639189d	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-17 18:06:56.691
c74db0a6-c958-4deb-893f-01bd1fa20f6d	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-17 18:25:00.305
722fcb18-c93f-4078-9838-4e4327460355	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	step1_complete	\N	{"step":1}	\N	\N	2026-04-17 18:25:25.924
cecfb11d-a101-4023-844a-a2d2e5f8560d	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-17 18:25:42.535
3b3e8753-244b-4b1b-85fc-10ccc9a592dd	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-18 07:37:00.791
af5c9485-6307-4625-8e20-82028caaed87	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-18 19:33:30.459
6f4771ab-a69a-4501-b245-755f537ecf6e	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	step2_complete	\N	{"step":2,"status":"completed"}	\N	\N	2026-04-18 19:33:41.301
a5548e65-81d9-406d-8401-4be59aaabd74	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-18 19:50:49.429
787ad4b9-5002-47b7-9b2c-b60786d251d9	5d719c72-f338-4e04-bd9f-bbf843b4d81b	aa62bac0-30e3-4e06-9881-340248455f4d	complete	IN_PROGRESS	PENDING_REVIEW	1	\N	2026-04-18 19:53:31.605
0c1253fe-345f-41a9-bd57-a6bf79049196	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-18 20:01:15.4
064cac2f-106d-4cb4-87a2-a4341c3feacb	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	step3_complete	\N	{"step":3}	\N	\N	2026-04-18 20:01:20.293
0c487692-0ab1-4465-9931-8c589d5bd6b5	a65dc81a-a4c2-418a-aace-a31bde9583fa	aa62bac0-30e3-4e06-9881-340248455f4d	step4_complete	\N	{"step":4,"status":"completed"}	\N	\N	2026-04-18 20:01:31.556
796e8db6-4997-464d-9261-87219899c3d6	6f973da4-3fd2-427f-bba5-778e43fd5bb8	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	IN_PROGRESS	\N	\N	2026-04-18 23:37:28.115
f10d8da9-9280-43c1-b38a-e42c971edc03	88a30006-4d58-4e49-87ba-fab108a999c5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	create	\N	{"status":"PENDING","priority":"NORMAL","type":"FAULT_REPAIR"}	\N	\N	2026-04-22 08:24:01.014
9abb1c48-53f0-4b58-b61f-c1a2f98a3e0d	88a30006-4d58-4e49-87ba-fab108a999c5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	claim	PENDING	ASSIGNED	自主接单	\N	2026-04-22 08:24:16.869
03fa1798-905d-4bf6-973a-0a895bd0a154	88a30006-4d58-4e49-87ba-fab108a999c5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	start	ASSIGNED	IN_PROGRESS	\N	\N	2026-04-22 08:24:23.185
79a9e252-ce53-45c0-83de-e79af5f174eb	84820439-cf06-4c28-bfe0-3ff192ba8bc9	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-22 08:29:42.84
fee5ef95-f2e0-4698-b810-5c749b073860	9527d60e-3282-4dd3-bdf7-c94df066def9	aa62bac0-30e3-4e06-9881-340248455f4d	create	\N	{"status":"PENDING","priority":"NORMAL","type":"FAULT_REPAIR"}	\N	\N	2026-04-22 08:30:53.422
e33abe08-08cf-4223-93d6-a0fb66a6aff9	9527d60e-3282-4dd3-bdf7-c94df066def9	aa62bac0-30e3-4e06-9881-340248455f4d	claim	PENDING	ASSIGNED	自主接单	\N	2026-04-22 08:31:12.716
7f5be2bb-9f73-4ea1-9a18-fb51c38cb6ef	9527d60e-3282-4dd3-bdf7-c94df066def9	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	IN_PROGRESS	\N	\N	2026-04-22 08:42:35.183
288726c6-dcff-47d4-ba3a-40c1a048b990	84820439-cf06-4c28-bfe0-3ff192ba8bc9	aa62bac0-30e3-4e06-9881-340248455f4d	start	ASSIGNED	ASSIGNED	\N	\N	2026-04-22 09:13:46.776
fbc89813-f8d0-4a1a-8c26-c43d21543df6	52650102-0b0b-42ea-b677-55b543f23b67	6ad02c6f-5853-44e6-af45-898bfbdfcea1	create	\N	{"status":"ASSIGNED","priority":"NORMAL","type":"FAULT_REPAIR"}	\N	\N	2026-04-22 13:46:30.045
e70b8efc-6d0d-43d3-a05d-b79f402e45b8	52650102-0b0b-42ea-b677-55b543f23b67	f7a717e6-1c23-410f-b01a-73e96f01c9d4	start	ASSIGNED	IN_PROGRESS	\N	\N	2026-04-22 13:46:50.942
\.


--
-- Data for Name: requisition_items; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.requisition_items (id, requisition_id, item_id, quantity, approved_qty) FROM stdin;
89644619-a9bc-49a3-b8c6-2f1eac87b75b	a0c8165f-3fed-4c99-9874-ada075847aa5	9b002cef-31dd-43d2-8bd6-f1298fbfe3f9	1	1
25752196-6440-4335-b6a1-0458d95d8de2	aeb5bb86-b9d2-4752-912c-d07742f9b6f2	a97a8e98-5579-4fc9-ba65-3b55ae3a2545	8	\N
1283fc96-8552-46d9-94df-5a4daf1247f9	aeb5bb86-b9d2-4752-912c-d07742f9b6f2	9b002cef-31dd-43d2-8bd6-f1298fbfe3f9	1	\N
\.


--
-- Data for Name: requisitions; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.requisitions (id, type, status, requester_id, approver_id, approved_at, remark, reject_reason, ticket_id, created_at, updated_at) FROM stdin;
a0c8165f-3fed-4c99-9874-ada075847aa5	REQUISITION	APPROVED	6ad02c6f-5853-44e6-af45-898bfbdfcea1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	2026-04-19 09:53:41.701	测试领用	\N	\N	2026-04-19 09:53:41.413	2026-04-19 09:53:41.702
aeb5bb86-b9d2-4752-912c-d07742f9b6f2	REQUISITION	PENDING	f7a717e6-1c23-410f-b01a-73e96f01c9d4	\N	\N	领用申请	\N	\N	2026-04-20 14:12:30.112	2026-04-20 14:12:30.112
\.


--
-- Data for Name: system_configs; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.system_configs (id, key, value, description, updated_at) FROM stdin;
bf444d9c-efc2-4b47-bb43-de8e9ad52f14	permissions	{"dashboard":["ADMIN","MANAGER","TECHNICIAN","VIEWER"],"tickets":["ADMIN","MANAGER","TECHNICIAN","VIEWER"],"ticketCreate":["ADMIN","MANAGER","TECHNICIAN"],"ticketAssign":["ADMIN","MANAGER"],"ticketClose":["ADMIN","MANAGER"],"ticketReopen":["ADMIN","MANAGER"],"devices":["ADMIN","MANAGER","TECHNICIAN","VIEWER"],"deviceCreate":["ADMIN","MANAGER","TECHNICIAN"],"deviceDelete":["ADMIN"],"deviceImport":["ADMIN","MANAGER","TECHNICIAN"],"map":["ADMIN","MANAGER","TECHNICIAN","VIEWER"],"inventory":["ADMIN","MANAGER","TECHNICIAN"],"inventoryTransactions":["ADMIN","MANAGER","TECHNICIAN"],"inventoryOutbound":["ADMIN","MANAGER","TECHNICIAN"],"inventoryTechnicianReq":["ADMIN","MANAGER","TECHNICIAN"],"reports":["ADMIN","MANAGER"],"users":["ADMIN","MANAGER"],"userCreate":["ADMIN"],"userDelete":["ADMIN"],"logs":["ADMIN","MANAGER"]}	系统权限配置	2026-04-19 04:40:01.809
\.


--
-- Data for Name: technician_inventory; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.technician_inventory (id, item_id, user_id, quantity, created_at, updated_at) FROM stdin;
5a529bf1-f5c1-41a3-823f-fc4230184885	9b002cef-31dd-43d2-8bd6-f1298fbfe3f9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	1	2026-04-19 09:53:41.698	2026-04-19 09:53:41.698
\.


--
-- Data for Name: ticket_attachments; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.ticket_attachments (id, ticket_id, file_name, file_path, file_size, file_type, uploaded_by, created_at) FROM stdin;
a4c40047-b506-4880-bf81-0aa987bf4ec4	5d719c72-f338-4e04-bd9f-bbf843b4d81b	389ea35a-07a5-4f41-886f-a4c06997581f.jpg	/uploads/389ea35a-07a5-4f41-886f-a4c06997581f.jpg	0	image	dc2c6fcb-808a-4131-871f-716a358c8ffa	2026-04-18 19:53:31.603
\.


--
-- Data for Name: ticket_comments; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.ticket_comments (id, ticket_id, user_id, content, images, created_at) FROM stdin;
\.


--
-- Data for Name: tickets; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.tickets (id, ticket_no, title, description, type, priority, status, device_id, creator_id, assignee_id, deadline, started_at, completed_at, closed_at, solution, result_remark, work_longitude, work_latitude, created_at, updated_at, "currentStep", step1_at, step1_photos, step1_remark, step1_status, step2_at, step2_cable_meters, step2_contact_name, step2_contact_phone, step2_meter_no, step2_photos, step2_power_type, step2_remark, step2_status, step3_at, step3_photos, step3_status, step4_at, step4_ip_address, step4_photos, step4_status, step3_remark, step4_remark) FROM stdin;
188c7d55-2ea0-497d-8c46-c2660eb6bccf	TW20260417M21F9G	洪州大道农业银行门口人脸抓拍两个	掉电	FAULT_REPAIR	NORMAL	IN_PROGRESS	285d3e26-89f1-4cab-963a-30166b892371	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	2026-04-17 15:18:34.789	\N	\N	\N	\N	\N	\N	2026-04-17 15:16:12.2	2026-04-17 15:18:34.79	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
4ddce7a3-b1a7-4fbf-95c1-b5be0b31bea9	TW20260417001	中心广场热成像摄像头故障	摄像头画面黑屏，疑似供电模块损坏，需要现场排查。	FAULT_REPAIR	HIGH	ASSIGNED	\N	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-17 13:43:10.879	2026-04-17 15:20:04.833	1	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
89d2a3aa-5007-4457-b832-90c6f6c16fcb	TW20260417QU8IKS	洪州大道农业银行门口人脸抓拍两个	11	NEW_BUILD	NORMAL	IN_PROGRESS	285d3e26-89f1-4cab-963a-30166b892371	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	2026-04-17 15:20:37.825	\N	\N	\N	\N	\N	\N	2026-04-17 15:19:44.009	2026-04-17 15:21:22.29	2	2026-04-17 15:21:22.289	\N		pending	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
d7ebf0dd-85a8-46ac-b329-8f4dc0728725	TW202604194317DE03	测试工单导入-测试新建摄像头B - 测试新建摄像头B	测试导入工单	FAULT_REPAIR	NORMAL	CLOSED	\N	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	2026-04-19 10:29:39.185	\N	\N	\N	\N	2026-04-19 10:28:52.052	2026-04-19 10:29:39.186	1	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
be19687b-edb1-4a41-bc95-88a82a201852	TW542215350012	建设 - 九龙街道花田路与建设路十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6b4d3d1e-7137-4c73-8542-2b9a5aa42ad0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.537	2026-04-21 06:50:21.537	2	2026-04-21 06:50:21.535	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
5d719c72-f338-4e04-bd9f-bbf843b4d81b	TW20260418NUVA05	洪州大道农业银行门口人脸抓拍两个	1	FAULT_REPAIR	NORMAL	PENDING_REVIEW	285d3e26-89f1-4cab-963a-30166b892371	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	2026-04-17 17:45:36.468	2026-04-18 19:53:31.599	\N	1	\N	106.6258737566423	30.44819277421058	2026-04-17 16:04:15.362	2026-04-18 19:53:31.6	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
d1332974-82b2-4c04-9845-a5ca577f2ecc	TW542215430013	建设 - 九龙街道花田路与建设路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4e80048c-015f-4581-8403-23905d7b5210	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.545	2026-04-21 06:50:21.545	2	2026-04-21 06:50:21.543	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
a65dc81a-a4c2-418a-aace-a31bde9583fa	TW20260418MK1PME	洪州大道农业银行门口人脸抓拍两个	2	NEW_BUILD	NORMAL	CLOSED	285d3e26-89f1-4cab-963a-30166b892371	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	2026-04-18 20:01:15.397	\N	2026-04-20 07:09:59.088	\N	\N	\N	\N	2026-04-17 16:04:28.294	2026-04-20 07:09:59.089	0	2026-04-17 18:25:25.92	\N		pending	2026-04-18 19:33:41.296	\N	\N	\N	\N	\N	\N		completed	2026-04-18 20:01:20.29	\N	pending	2026-04-18 20:01:31.553	\N	\N	completed		
57f663a6-c055-4c1b-a385-00edfd1e1429	TW542215460014	建设 - 九龙街道建设路与花田路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c6a2104e-886b-47d6-b669-e84c637b1302	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.548	2026-04-21 06:50:21.548	2	2026-04-21 06:50:21.547	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:3m，法兰角度:180°，箱子方向:正面	
6f973da4-3fd2-427f-bba5-778e43fd5bb8	TW20260419F5895A84	洪州大道农业银行门口人脸抓拍两个	。	FAULT_REPAIR	NORMAL	IN_PROGRESS	285d3e26-89f1-4cab-963a-30166b892371	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	2026-04-18 23:37:28.111	\N	\N	\N	\N	\N	\N	2026-04-18 23:36:46.895	2026-04-18 23:37:28.112	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
02ee5c27-95ad-43b7-b8f3-db4f525f34a9	TWMO5MIGDYMFJM	测试新建摄像头B - 新建安装	设备编号: TEST-NB-002\n位置: 测试位置B\n需要进行新建安装	NEW_BUILD	NORMAL	CLOSED	\N	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	2026-04-19 10:29:20.344	\N	\N	\N	\N	2026-04-19 10:28:49.655	2026-04-19 10:29:20.345	1	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
40de3dd7-70d0-4430-b0ea-2a4e5278750f	TW542215490015	建设 - 九龙街道建设路与花田路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	f30f4ee8-0f83-4176-b54d-cedd0fa40431	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.55	2026-04-21 06:50:21.55	2	2026-04-21 06:50:21.549	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
163f11bf-75fb-466d-b576-4443f4873c5a	TW542215520016	建设 - 九龙街道建设路与花田路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b37ac855-37e3-415e-8bc7-1791b345f040	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.553	2026-04-21 06:50:21.553	2	2026-04-21 06:50:21.552	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:3m，法兰角度:180°，箱子方向:正面	
f7082e9f-128f-4444-9acc-f3746be28826	TW542215540017	建设 - 九龙街道广岳大道一段法院车站旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	caa0f9d7-16ce-4efa-9da7-2a8606fb3f3e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.555	2026-04-21 06:50:21.555	2	2026-04-21 06:50:21.554	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
4d833cd3-411b-4812-b028-7d918842aa43	TW542215560018	建设 - 九龙街道广岳大道-成果路路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	27fb6d6d-8ef5-4656-bf2f-79b24a04e0b7	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.557	2026-04-21 06:50:21.557	2	2026-04-21 06:50:21.556	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:1m，法兰角度:180°，箱子方向:正面	
4bcd2cbe-b96d-4c74-91fe-884869d4bf5d	TW542215580019	建设 - 九龙街道广岳大道-成果路路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ae5477c0-2091-4b37-b5e2-8f5eb2040d4a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.559	2026-04-21 06:50:21.559	2	2026-04-21 06:50:21.558	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
a2a4d4fc-2b70-4891-b785-02fc692248cb	TW542215600020	建设 - 九龙街道广岳大道与成果路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4bfaf6ea-90ea-49d7-9b5d-48009120408d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.561	2026-04-21 06:50:21.561	2	2026-04-21 06:50:21.56	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.9m，支臂2:1m，法兰角度:180°，箱子方向:正面	
d025d346-a0b4-444f-b9c4-0adb76ed7701	TW202604198A1DDA1E	测试导入工单 - 民主村新增球机一个 004	测试	FAULT_REPAIR	NORMAL	PENDING	503235b2-1b83-46cd-be02-f9ea471981b1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-19 10:37:15.854	2026-04-19 10:37:15.854	1	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
d2e77092-b855-4f23-9daf-ebacf47faa86	TW542215720026	建设 - 九龙街道银城东路与广岳大道十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a441e4a4-7773-49c7-a7c5-2772eb1b5e76	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.573	2026-04-21 06:50:21.573	2	2026-04-21 06:50:21.572	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
6844a353-39d7-47e1-946d-11facaee9457	TW2026042045FA7760	葫芦岛新增点位003	掉电	FAULT_REPAIR	NORMAL	PENDING	8c8c4b68-19e3-4153-bd1e-14728fbb0773	6ad02c6f-5853-44e6-af45-898bfbdfcea1	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-20 06:44:01.23	2026-04-20 06:44:01.23	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
9c0aebe4-641e-44d9-8999-776a0f763608	TW542215610021	建设 - 九龙街道广岳大道-成果路路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	3131525a-f2d8-48eb-b253-2139e5424ecc	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.562	2026-04-21 06:50:21.562	2	2026-04-21 06:50:21.562	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:1.1m，法兰角度:180°，箱子方向:正面	
5dd4912f-e5f1-4fd5-8263-5185619cb033	TW542215630022	建设 - 九龙街道大西街东一段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1073940d-ed9a-4474-8729-3980c544285d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.564	2026-04-21 06:50:21.564	2	2026-04-21 06:50:21.564	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:3m，法兰角度:180°，箱子方向:正面	
c387ec68-8933-42bb-a646-99f0cb78e1c1	TWMO5MIGDSPEJ0	测试新建摄像头A - 新建安装	设备编号: TEST-NB-001\n位置: 测试位置A\n需要进行新建安装	NEW_BUILD	NORMAL	CLOSED	\N	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	2026-04-19 10:29:20.606	\N	\N	\N	\N	2026-04-19 10:28:49.649	2026-04-19 10:29:20.607	1	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
23d4847a-c839-4fd4-8762-6c1222e3651a	TW542215740027	建设 - 九龙街道银城东路与广岳大道十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	501dded7-e179-4113-9489-17942a813385	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.574	2026-04-21 06:50:21.574	2	2026-04-21 06:50:21.574	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
f04f4f26-4ba7-4410-a123-4ff023cb0246	TW542215790030	建设 - 九龙街道广岳大道与银城东路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1e8fcd0f-5e6c-4292-88e1-a99a4178c562	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.58	2026-04-21 06:50:21.58	2	2026-04-21 06:50:21.579	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
519d51b7-0ad0-4dd2-9f16-cbc2ffd03824	TW542215840033	建设 - 九龙街道建设路与花田路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d2565539-6730-457b-a068-66f92c646f2c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.585	2026-04-21 06:50:21.585	2	2026-04-21 06:50:21.584	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:3m，法兰角度:180°，箱子方向:正面	
580e2bbf-adff-4c82-8b17-e9960503932c	TW542215860034	建设 - 九龙街道建设路与花田路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e6ba9e8e-8cae-4ac8-b500-3acb87d0191e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.586	2026-04-21 06:50:21.586	2	2026-04-21 06:50:21.586	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
3cf8a9ef-1ab0-4b1c-b444-abbc8a60467f	TW542215890036	建设 - 九龙街道广岳大道一段法院车站旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	291d6766-53ec-41ed-a822-82ceb6497938	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.59	2026-04-21 06:50:21.59	2	2026-04-21 06:50:21.589	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
592303f4-4806-4ef9-b240-b743e0b3d56a	TW542215910037	建设 - 九龙街道广岳大道-成果路路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1c783d76-989a-4318-8522-3645a532a9c8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.592	2026-04-21 06:50:21.592	2	2026-04-21 06:50:21.591	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:1m，法兰角度:180°，箱子方向:正面	
aa6c8032-421c-4eca-9e8c-ad9cf4e98e92	TW542215920038	建设 - 九龙街道广岳大道-成果路路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c877e9a7-474b-4d45-9f22-85442b91ec35	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.593	2026-04-21 06:50:21.593	2	2026-04-21 06:50:21.592	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
4546ab80-2067-4ce9-94fa-c0c928813bed	TW542215940039	建设 - 九龙街道广岳大道与成果路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9adfd2f4-f600-453a-9932-5da4d132f038	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.595	2026-04-21 06:50:21.595	2	2026-04-21 06:50:21.594	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.9m，支臂2:1m，法兰角度:180°，箱子方向:正面	
f795c87f-1698-403a-8734-6467c2615cb7	TW542215960040	建设 - 九龙街道广岳大道-成果路路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1a1c6ad2-ffcf-4a9d-a046-7fae6b2b58ff	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.597	2026-04-21 06:50:21.597	2	2026-04-21 06:50:21.596	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:1.1m，法兰角度:180°，箱子方向:正面	
339649eb-9bf7-43d7-8e13-f01dcbce377a	TW542215980041	建设 - 九龙街道大西街东一段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5949bc5b-e922-461e-b240-ab55ec40d153	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.599	2026-04-21 06:50:21.599	2	2026-04-21 06:50:21.598	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:3m，法兰角度:180°，箱子方向:正面	
090dbba9-e3a1-4279-9947-bc7823254d4d	TW542215650023	建设 - 九龙街道大西街东一段号前人行道	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	711401f6-48b2-4098-96c5-3dde5945d244	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.566	2026-04-21 06:50:21.566	2	2026-04-21 06:50:21.565	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
c82e3bdb-abc2-4759-8b6b-3bcda163b0f1	TW542215670024	建设 - 九龙街道成果路-广岳大道路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	fdf844da-8dec-4de2-995f-0b8c41f4c08c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.568	2026-04-21 06:50:21.568	2	2026-04-21 06:50:21.567	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
2d4edc92-fe7d-49d9-ae93-4d60f8636571	TW542215700025	建设 - 九龙街道成果街号大门旁枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7bf2ebab-f61c-41e4-97cb-e2c5f832b000	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.571	2026-04-21 06:50:21.571	2	2026-04-21 06:50:21.57	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2m，法兰角度:180°，箱子方向:正面	
d7451d3e-cd07-4f33-8427-06fba33ac9c5	TW542215750028	建设 - 九龙街道银城东路与广岳大道十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4a8b1f94-2c2f-4db2-94b3-ef71001b65be	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.576	2026-04-21 06:50:21.576	2	2026-04-21 06:50:21.575	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2m，支臂2:4m，法兰角度:180°，箱子方向:正面	
dab64341-5a85-4294-9f7f-85823f104663	TW542215820032	建设 - 九龙街道花田路与建设路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d08400a9-8d4a-4598-a14e-0e2609839bde	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.583	2026-04-21 06:50:21.583	2	2026-04-21 06:50:21.582	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
a2fac95f-156a-47f3-a1bf-bcd9dbae137e	TW542215770029	建设 - 九龙街道广岳大道与银城东路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	481493b8-77f7-4160-9f10-f1196b6429f0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.578	2026-04-21 06:50:21.578	2	2026-04-21 06:50:21.577	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
66bdc9cb-2c68-4cdd-b5ce-bc1696f5e749	TW542216040044	建设 - 九龙街道成果街号大门旁枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	672964d3-b9eb-4457-afc3-237916bf8fc3	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.605	2026-04-21 06:50:21.605	2	2026-04-21 06:50:21.604	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2m，法兰角度:180°，箱子方向:正面	
4e3171a4-7afc-44a2-8ea6-e26f80537508	TW542216060045	建设 - 九龙街道银城东路与广岳大道十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a2ab9821-fbf3-4809-9e40-278602023b3f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.606	2026-04-21 06:50:21.606	2	2026-04-21 06:50:21.606	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
47037761-f5aa-42a2-8512-a41112d3ada3	TW542216180052	建设 - 九龙街道公拱路第二幼儿园对面	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bfdc2009-e0f2-47ca-9edb-b62f91f3bf4c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.618	2026-04-21 06:50:21.618	2	2026-04-21 06:50:21.618	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:90°，箱子方向:正面	
229ff834-134d-442d-9797-1f8ba34a03a3	TW542216210054	建设 - 九龙街道大西街东一段号停车场	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b5e89e9b-9efa-4209-9434-aefb77f6d431	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.622	2026-04-21 06:50:21.622	2	2026-04-21 06:50:21.621	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:3m，法兰角度:180°，箱子方向:正面	
92bf99f6-be9d-4641-8a5a-dbf776c74b94	TW542216240056	建设 - 九龙街道广岳大道与银城东路十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	659feda4-b26e-4c66-ae77-ae4791f091e4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.625	2026-04-21 06:50:21.625	2	2026-04-21 06:50:21.624	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.5m，法兰角度:90°，箱子方向:正面	
6b60d85c-094b-4aed-9847-bd53e66b30f1	TW542216330061	建设 - 九龙街道花田路与广岳大道十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	150cdb91-f0cc-4f21-9840-088f2fbaf688	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.634	2026-04-21 06:50:21.634	2	2026-04-21 06:50:21.633	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
a4a0d1b8-3abb-468d-a45b-8961879b1083	TW542216350062	建设 - 九龙街道花田路与广岳大道十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0d2dfa0e-ef6b-4d0e-949e-a3eb0b1fd201	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.636	2026-04-21 06:50:21.636	2	2026-04-21 06:50:21.635	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
4eb89dec-bb96-465f-9c90-858f5fc7546e	TW542216810088	建设 - 九龙街道安拱路与成果路十字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bef33072-5837-421c-b91a-5e7492d431b2	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.681	2026-04-21 06:50:21.681	2	2026-04-21 06:50:21.681	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
ba2f517f-a3ae-4b12-8ce0-e9e03e46a8e0	TW542216070046	建设 - 九龙街道银城东路与广岳大道十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1bfca046-b603-436c-8cb4-32975f4f43ab	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.608	2026-04-21 06:50:21.608	2	2026-04-21 06:50:21.607	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ee7bd060-3259-4d0a-916f-90abb71a19a9	TW542216110048	建设 - 九龙街道广岳大道与银城东路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	05553b2d-8b2c-4553-bdc6-501bd59c6e79	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.612	2026-04-21 06:50:21.612	2	2026-04-21 06:50:21.611	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a74d8002-c124-4ef0-8dde-49a3cdb79b51	TW542216160051	建设 - 九龙街道广岳大道余家河广场右侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	00911fcb-7700-4b0d-ab35-498cf0e712ad	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.617	2026-04-21 06:50:21.617	2	2026-04-21 06:50:21.616	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
298ae27b-4717-4691-9371-b832b82d2da3	TW542216190053	建设 - 九龙街道广岳大道与银城东路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	3de50fad-a49f-49d0-b3df-b60daaa9fb13	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.62	2026-04-21 06:50:21.62	2	2026-04-21 06:50:21.619	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
fbcff453-7147-423c-85c5-ae60b986746a	TW542216230055	建设 - 九龙街道广岳大道一段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e9924245-6737-4c85-a185-01358202f959	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.624	2026-04-21 06:50:21.624	2	2026-04-21 06:50:21.623	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c5452f9b-c62e-4d6f-a3da-b0d6ba8095fa	TW542216260057	建设 - 九龙街道银城东与广岳大道十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	af8effea-37fe-4603-9668-03eb32c818fd	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.627	2026-04-21 06:50:21.627	2	2026-04-21 06:50:21.626	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
9a545214-a9f2-4b7a-8fad-7ff4a2ae85ab	TW542216280058	建设 - 九龙街道花田路与广岳大道十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	354df818-87b9-4d12-b83a-d7cc63e92a71	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.629	2026-04-21 06:50:21.629	2	2026-04-21 06:50:21.628	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
d5d453e1-25e0-483d-a977-f0d14300fcf9	TW542216300059	建设 - 九龙街道花田路与广岳大道十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	961094fa-9eee-457c-9984-f86449a634aa	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.63	2026-04-21 06:50:21.63	2	2026-04-21 06:50:21.63	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
2537afd1-1be1-4730-a0e9-34d52f6fb516	TW542216310060	建设 - 九龙街道广岳大道与花田路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	3c1e1013-1f31-41e5-b0d6-37e94484167e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.632	2026-04-21 06:50:21.632	2	2026-04-21 06:50:21.631	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
7a6fe3d0-aa10-4a57-af00-ee16a43eeb84	TW542216380064	建设 - 九龙街道广岳大道与花田路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d5eb5694-deda-4652-8de6-331c62cdecb5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.639	2026-04-21 06:50:21.639	2	2026-04-21 06:50:21.638	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a694b7eb-ee6a-446b-8e2a-e73fa1df4e58	TW542216400065	建设 - 九龙街道广岳大道与花田路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	da34fc21-b90d-49de-94ff-0479bbb8656b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.641	2026-04-21 06:50:21.641	2	2026-04-21 06:50:21.64	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2m，法兰角度:180°，箱子方向:正面	
ddfc574a-0f30-4b9e-bcfa-ab9440949a45	TW542216580075	建设 - 花园镇翔凤大道南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	588f7c17-2d1a-41de-9b83-640a1ef14c8d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.659	2026-04-21 06:50:21.659	2	2026-04-21 06:50:21.658	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:3m，法兰角度:180°，箱子方向:正面	
355d823d-9958-4024-9fa0-06014c479565	TW542216590076	建设 - 花园镇翔凤大道与花园路东三段南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0625dcb1-4808-408f-bfa4-a0e0a6f7d721	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.66	2026-04-21 06:50:21.66	2	2026-04-21 06:50:21.66	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:3m，法兰角度:180°，箱子方向:正面	
8651eeec-815d-45de-95e7-4ece141e4e93	TW542216650079	建设 - 花园镇翔凤大道北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	21900318-846a-46c4-8b01-68afa8c73eaf	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.665	2026-04-21 06:50:21.665	2	2026-04-21 06:50:21.665	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:3m，法兰角度:180°，箱子方向:正面	
3907bbb3-35ef-4a6f-b3d2-2125a873300b	TW542216700082	建设 - 花园镇花路东二段9号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	355a26f4-4e33-4c38-b47c-6d4aafc2e6f0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.671	2026-04-21 06:50:21.671	2	2026-04-21 06:50:21.67	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:1.2m，法兰角度:180°，箱子方向:侧面	
816285c7-755c-4251-9b3e-06d1275714f3	TW542216730084	建设 - 九龙街道成果路94号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1645a9fc-ef71-4476-83fd-1017adc6bdfe	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.674	2026-04-21 06:50:21.674	2	2026-04-21 06:50:21.673	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
24b62063-d716-48b6-8e19-4355a54e0a0e	TW542217820144	建设 - 九龙街道站前大道与广岳大道十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bdf7744c-ce56-44de-a87c-3f6fc94d543e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.783	2026-04-21 06:50:21.783	2	2026-04-21 06:50:21.782	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
2b05f6be-95a8-43f0-a81c-b8aca5e8f5b7	TW542216750085	建设 - 九龙街道成果路与安拱路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	cef7f333-be96-4e1e-bbcd-c08829735d10	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.676	2026-04-21 06:50:21.676	2	2026-04-21 06:50:21.675	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，支臂2:0.8m，法兰角度:180°，箱子方向:正面	
6dcd7b7f-c55f-4856-8a31-001cd938fbeb	TW542216770086	建设 - 九龙街道成果路号五里排小区	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	abc79b81-87f4-40a5-a50c-72526fc17a2e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.678	2026-04-21 06:50:21.678	2	2026-04-21 06:50:21.677	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
96160ca1-a1cb-46c3-a698-43318a9cbf3a	TW542216670080	建设 - 花园镇翔凤大道与花园路东三段北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	30fe316b-868d-44b4-a39b-c5d7f30c45a4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.667	2026-04-21 06:50:21.667	2	2026-04-21 06:50:21.667	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b01e0cbb-fd1e-4ed4-a05a-d3a569c8a34a	TW542219440234	建设 - 朝阳街道滨河东路与翔凤大道十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7e26f467-477e-446a-b410-2c2888418eb9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.945	2026-04-21 06:50:21.945	2	2026-04-21 06:50:21.944	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，法兰角度:180°，箱子方向:正面	
04726060-273e-4be3-a24a-036123df0d47	TW542217800143	建设 - 九龙街道站前大道与广岳大道十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	65600402-c54f-41e4-8aa6-d882e77b186c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.781	2026-04-21 06:50:21.781	2	2026-04-21 06:50:21.78	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	是	pending	\N	\N	\N	\N	\N	\N	\N		
1664cfc5-22e2-42ca-b885-5d4c8c0bc1fe	TW542216720083	建设 - 九龙街道安拱路东一段号对面	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bb567376-b707-4664-bb1a-949f4504bdf4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.673	2026-04-21 06:50:21.673	2	2026-04-21 06:50:21.672	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
350f85af-f053-4faa-98ff-25015af0f62e	TW542219070213	建设 - 九龙街道学苑路-锦绣路路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	61ddfec2-9d48-4201-a760-485497cf0a6a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.908	2026-04-21 06:50:21.908	2	2026-04-21 06:50:21.907	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b6e4eb83-7945-49b8-a676-141525d61493	TW542216820089	建设 - 九龙街道安拱路东一段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d4f38a28-8053-46fb-bb90-58b52f306a19	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.683	2026-04-21 06:50:21.683	2	2026-04-21 06:50:21.682	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:4m，支臂2:0.9m，法兰角度:180°，箱子方向:正面	
24ec3695-b10a-4257-af7d-d031918ff094	TW542216840090	建设 - 九龙街道花田路与安拱路十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6b674b45-6907-474c-a842-00af706d9d78	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.685	2026-04-21 06:50:21.685	2	2026-04-21 06:50:21.684	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
cd1fdba1-d127-4732-b85c-84a792a6085c	TW542216890092	建设 - 九龙街道花田路与安拱路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	57a7416e-fcdf-4864-9e90-80201d28ad07	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.69	2026-04-21 06:50:21.69	2	2026-04-21 06:50:21.689	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.6m，支臂2:4m，法兰角度:180°，箱子方向:正面	
443f23e9-1b15-4ee2-a789-e119d098e903	TW542216910093	建设 - 九龙街道安拱路与银城东路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6e759e34-1234-4090-9074-b8910938c455	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.692	2026-04-21 06:50:21.692	2	2026-04-21 06:50:21.691	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:180°，箱子方向:正面	
034bdaf3-8569-4a5f-b2b3-836d7bf91a60	TW542216930094	建设 - 九龙街道安拱路与银城东路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0fb4af6d-1fd1-4bc4-ba17-3efbca0cba17	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.693	2026-04-21 06:50:21.693	2	2026-04-21 06:50:21.693	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2m，法兰角度:180°，箱子方向:正面	
8bb99f9d-84f0-481b-b8be-7beb30e57112	TW542216940095	建设 - 九龙街道安拱路与银城东路十字路口北侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b3cb6d86-6514-410a-9fd4-e27f2006c52f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.695	2026-04-21 06:50:21.695	2	2026-04-21 06:50:21.694	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
bc636365-30b2-4116-af06-60cf483e1599	TW542216960096	建设 - 九龙街道安拱路与花田路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bbfc2cfc-2bc5-4582-817c-f7937735b74b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.697	2026-04-21 06:50:21.697	2	2026-04-21 06:50:21.696	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.5m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
8e0466bd-80c1-4213-87d3-038ce9d20e0b	TW542216980097	建设 - 九龙街道安拱路与花田路十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	aec29209-d50c-483e-b9a2-fe0d2bead2ca	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.698	2026-04-21 06:50:21.698	2	2026-04-21 06:50:21.698	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.7m，支臂2:2m，法兰角度:180°，箱子方向:正面	
b1eb8256-ce03-4f4c-b55b-e6b5794f59a6	TW542217010099	建设 - 九龙街道成果路号铁路小区大门旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d3c0b8a7-441a-4b70-9d69-f7120df49011	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.702	2026-04-21 06:50:21.702	2	2026-04-21 06:50:21.701	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:1.7m，法兰角度:180°，箱子方向:正面	
9ecfeb0f-a320-4250-9e3c-6a244e0acaf9	TW542217030100	建设 - 九龙街道成果路丁字路口亿联旁南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	01ccf180-47e6-4c7c-be26-0ea636d7a70c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.704	2026-04-21 06:50:21.704	2	2026-04-21 06:50:21.703	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.8m，法兰角度:180°，箱子方向:正面	
334400d9-2f2a-4243-b15c-fbaa98eee102	TW542217040101	建设 - 九龙街道成果路丁字路口亿联旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7560bedd-8f95-4f4f-9b08-76a9e6c81cea	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.705	2026-04-21 06:50:21.705	2	2026-04-21 06:50:21.705	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
f02e0a67-adcd-471f-987b-060762b822eb	TW542217060102	建设 - 九龙街道翔凤大道与东湖路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e80a0289-d6b7-437e-9eb9-cd767180b7f8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.707	2026-04-21 06:50:21.707	2	2026-04-21 06:50:21.706	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
716eb2d5-5bb8-4211-a51f-c2c902adf82e	TW542217080103	建设 - 九龙街道翔凤大道与东湖路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	97e76059-68a7-46a3-b693-b80741806471	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.709	2026-04-21 06:50:21.709	2	2026-04-21 06:50:21.708	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:2m，法兰角度:180°，箱子方向:正面	
3299e66b-409d-4551-b0e1-311b4a0916b8	TW542217120105	建设 - 花园镇翔凤大道-东湖路路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ae79fc49-216f-4ad2-ac6a-4268caa34259	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.713	2026-04-21 06:50:21.713	2	2026-04-21 06:50:21.712	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.9m，支臂2:3m，法兰角度:180°，箱子方向:正面	
48e86a45-0cf4-49c9-8647-0a9402ef3001	TW542217140106	建设 - 花园镇翔凤大道-东湖路路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b60c5ec2-59dd-41c1-8a64-8169ca5ed876	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.714	2026-04-21 06:50:21.714	2	2026-04-21 06:50:21.714	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，支臂2:1.8m，法兰角度:180°，箱子方向:正面	
56d36f12-5732-4e8a-8e57-2285a6d367fa	TW542217150107	建设 - 九龙街道翔凤大道与安拱路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	90ccea0f-d391-47dc-a6f1-1b07fa4ee35d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.717	2026-04-21 06:50:21.717	2	2026-04-21 06:50:21.715	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3.3m，支臂2:2.7m，法兰角度:180°，箱子方向:正面	
2e15a74f-33fa-4824-85bf-97f477767220	TW542217180108	建设 - 九龙街道翔凤大道与安拱路十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0874787b-2c5b-495a-8f4f-49d69dc14c52	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.719	2026-04-21 06:50:21.719	2	2026-04-21 06:50:21.718	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
f503dee7-e644-4a03-90d7-d68a2a5470d2	TW542217490126	建设 - 九龙街道花田路上段与惠民街Y字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	32fd2352-e696-4891-b063-2664e929b1b1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.75	2026-04-21 06:50:21.75	2	2026-04-21 06:50:21.75	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
566fc346-390e-4762-9d2a-abc5dc4b147c	TW542217230111	建设 - 九龙街道建设东一段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4590262d-8fa4-4e72-9891-a48302c9f48b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.724	2026-04-21 06:50:21.724	2	2026-04-21 06:50:21.723	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:3m，法兰角度:180°，箱子方向:正面	
36a5749b-39f1-421d-b9b6-3a42e8972553	TW542217250112	建设 - 九龙街道建设东段号路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	71106791-2dff-44d3-aad6-3a8a60ecd8fa	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.726	2026-04-21 06:50:21.726	2	2026-04-21 06:50:21.725	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.9m，支臂2:3m，法兰角度:180°，箱子方向:正面	
c269d8f6-b747-4b2f-b3b3-46564a8045bb	TW542217270113	建设 - 九龙街道建设路东一段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ca15e12b-9199-4f49-8ed6-c8579944e971	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.728	2026-04-21 06:50:21.728	2	2026-04-21 06:50:21.727	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:3m，法兰角度:180°，箱子方向:正面	
004cc557-c7ee-4c31-8b8b-ce46d1fe0a56	TW542217280114	建设 - 九龙街道成果路与建设路十字路口北侧以西枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	caf33b3a-3187-4ffb-b8c2-ff099a1c6565	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.729	2026-04-21 06:50:21.729	2	2026-04-21 06:50:21.729	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
a5fc3208-9f52-4fb0-b8e4-39407b4cea65	TW542217300115	建设 - 九龙街道建设路与成果路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	8132fc65-2a9d-456e-b3e7-a283932b359f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.731	2026-04-21 06:50:21.731	2	2026-04-21 06:50:21.73	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，支臂2:3m，法兰角度:180°，箱子方向:正面	
0135e17a-b2c4-457b-86d2-d20f0b6ad548	TW542217320116	建设 - 九龙街道建设路东一段号旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4499791a-376d-452f-9373-f390886866c4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.733	2026-04-21 06:50:21.733	2	2026-04-21 06:50:21.732	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:3m，法兰角度:180°，箱子方向:正面	
04fb64b2-69f2-418d-9664-34d8dd3eb678	TW542217360118	建设 - 九龙街道成果街210号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bf414860-d999-4ed0-a575-947f55e71be4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.736	2026-04-21 06:50:21.736	2	2026-04-21 06:50:21.736	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:3.5m，法兰角度:180°，箱子方向:正面	
df641ff3-35c3-463e-ab91-e6b0ebbda87f	TW542217370119	建设 - 九龙街道建设路与银城东路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	2044836b-61e1-49a4-a6ec-5e4cb759b7c0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.738	2026-04-21 06:50:21.738	2	2026-04-21 06:50:21.737	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:90°，箱子方向:正面	
f7e1781d-2016-443e-a45c-a190ad878d04	TW542217390120	建设 - 九龙街道建设路与银城东路十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	53a4d513-d3cf-4b60-8e09-6c7f9b9f5814	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.74	2026-04-21 06:50:21.74	2	2026-04-21 06:50:21.739	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
8b5229e7-4790-44e5-9ff4-0458cbffef23	TW542217410121	建设 - 九龙街道建设路与银城东路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	22f68406-52c3-468e-8346-af37427c5f27	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.742	2026-04-21 06:50:21.742	2	2026-04-21 06:50:21.741	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.5m，支臂2:4m，法兰角度:180°，箱子方向:正面	
4e625f6e-4c26-4244-a667-fa11db28ac5b	TW542217430122	建设 - 九龙街道建设路与银城东路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	262f36b2-bf98-4039-9a29-94d66b775763	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.743	2026-04-21 06:50:21.743	2	2026-04-21 06:50:21.743	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:180°，箱子方向:正面	
0fd6c913-c530-4afe-9123-d067dd449c46	TW542217460124	建设 - 九龙街道花田路与建设路十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5dd4675c-ac10-4b07-a95c-07cd1aae367c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.747	2026-04-21 06:50:21.747	2	2026-04-21 06:50:21.746	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
9d8a1937-e1a6-4653-9a4e-febf673e4f61	TW542217480125	建设 - 九龙街道花田路与建设路十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	68c4b973-10c3-4430-82b2-323c4af3edc1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.749	2026-04-21 06:50:21.749	2	2026-04-21 06:50:21.748	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1m，法兰角度:180°，箱子方向:正面	
bacddada-c0ab-41c6-96e1-5ffe83be70a5	TW542217510127	建设 - 九龙街道惠民街苟角土鳝鱼对面	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4ae50745-3d01-4aa1-b415-e65e41bda804	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.752	2026-04-21 06:50:21.752	2	2026-04-21 06:50:21.751	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1m，法兰角度:180°，箱子方向:正面	
bf31ff1a-d19f-4901-af7a-13d725725793	TW542222120382	建设 - 街道凤山西路中段-大西街北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	2d4c46a8-0c7c-4aad-8f1b-0d31c9400de4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.213	2026-04-21 06:50:22.213	2	2026-04-21 06:50:22.212	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
f8f4c03f-d361-464f-8f94-cf54e3a7f18c	TW542217690137	建设 - 九龙街道银城东路号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	28b3ea03-4568-4796-b0f6-caeab6943b1b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.77	2026-04-21 06:50:21.77	2	2026-04-21 06:50:21.769	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.8m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
7875ea23-bb7a-4472-9c0a-582774a1ed09	TW542217730139	建设 - 九龙街道银城东路号安置房门口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	8d3ad941-f857-4928-8958-231df8bd271f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.773	2026-04-21 06:50:21.773	2	2026-04-21 06:50:21.773	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
c924dd11-6290-4b9e-87d1-596b0d7425b7	TW542217670136	建设 - 九龙街道银城东路号启睿第一实验学校	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	29ecf2c1-7155-4dad-af1f-2667df0cc7c4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.768	2026-04-21 06:50:21.768	2	2026-04-21 06:50:21.767	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:180°，箱子方向:正面	
6187c8f5-e7c5-4c24-b0b9-385a9c021846	TW542217890148	建设 - 九龙街道建设路与站前大道丁字路口北侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ca5c2e99-6c95-4025-886e-6199ab97eb69	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.79	2026-04-21 06:50:21.79	2	2026-04-21 06:50:21.789	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:3m，法兰角度:180°，箱子方向:正面	
40afbf12-af95-4a69-9cdc-d7f6c0d8dfc8	TW542217600132	建设 - 顾县镇平安街号对面球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	dc2d6f0c-9e93-4a30-97d7-a06aba015361	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.761	2026-04-21 06:50:21.761	2	2026-04-21 06:50:21.76	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
5b361d71-5783-4032-808e-1987c901ab4d	TW542217710138	建设 - 九龙街道银城东路与安拱路十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6fb0cd38-cd78-46f0-a76b-d4567e571377	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.772	2026-04-21 06:50:21.772	2	2026-04-21 06:50:21.771	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.9m，支臂2:3m，法兰角度:180°，箱子方向:正面	
0f910892-cf9e-43f5-b736-dbed894e234d	TW542217840145	建设 - 九龙街道站前大道号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6f9bdd5f-498c-4089-b286-45cb8c0128da	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.785	2026-04-21 06:50:21.785	2	2026-04-21 06:50:21.784	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2m，法兰角度:180°，箱子方向:正面	
75bcc9be-be18-4676-9335-a6fa52783159	TW542217740140	建设 - 九龙街道银城东路号安置房门口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c6dbffde-aea6-4bf8-ac9c-bae46e9ee2ed	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.775	2026-04-21 06:50:21.775	2	2026-04-21 06:50:21.774	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
603cf51e-200e-482d-afbc-5eb6696d7050	TW542217860146	建设 - 九龙街道银城东路与建设路十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bfbe5c5c-26e1-4c87-8b36-251c4ce33161	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.786	2026-04-21 06:50:21.786	2	2026-04-21 06:50:21.786	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.6m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
24feb1c4-1231-46d7-84e5-42aa9d009124	TW542217910149	建设 - 九龙街道建设路东二段与站前大道丁字路口南侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	28a3b98a-8449-419e-a5b5-85d7ee437aa9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.792	2026-04-21 06:50:21.792	2	2026-04-21 06:50:21.791	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:3m，法兰角度:180°，箱子方向:正面	
c2fca4f7-f093-4a34-a54c-85e5b1665831	TW542217980153	建设 - 九龙街道银城东路与建设路十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	56a44983-8933-4257-b7b9-bcc59d9ecd99	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.799	2026-04-21 06:50:21.799	2	2026-04-21 06:50:21.798	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.3m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
9c39f477-5029-4c4e-999e-05e91c12c790	TW542217930150	建设 - 九龙街道广岳大道向家沟村招呼站西北侧枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	83a37dd0-5ce8-4e9b-85e9-e534853b6ab5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.794	2026-04-21 06:50:21.794	2	2026-04-21 06:50:21.793	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
f4fbcadf-c8cf-4b32-9b06-4cc11ef0e91b	TW542217950151	建设 - 九龙街道丝绸路与花田路十字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5aa41b7a-2046-4d20-844e-1c80a3620a5f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.796	2026-04-21 06:50:21.796	2	2026-04-21 06:50:21.795	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
09ac641e-7e7f-4b49-9d03-0f6f7fa53a6c	TW542217970152	建设 - 九龙街道丝绸路与花田路十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	47ff90e0-c2b2-4c22-b357-e30a7bccec41	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.797	2026-04-21 06:50:21.797	2	2026-04-21 06:50:21.797	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
de06afe9-7f53-4ad6-992c-aeb50721dfe5	TW542218090159	建设 - 朝阳街道龙凤路与成果路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	74852106-2d88-49c2-a31c-63d357a28c9f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.81	2026-04-21 06:50:21.81	2	2026-04-21 06:50:21.809	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
e6828776-42fd-4813-bf72-7482c9d7735f	TW542218070158	建设 - 朝阳街道龙凤路与成果路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5c138aba-6b83-4976-8359-521e14e0d55a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.808	2026-04-21 06:50:21.808	2	2026-04-21 06:50:21.807	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
88a30006-4d58-4e49-87ba-fab108a999c5	TW20260422D375C1D2	DX南站停车场入口2GD202211	【设备信息】\n位置: 经开区\n\n	FAULT_REPAIR	NORMAL	IN_PROGRESS	0d203cb2-a267-4514-ab4b-f46c6973f393	6ad02c6f-5853-44e6-af45-898bfbdfcea1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	\N	2026-04-22 08:24:23.182	\N	\N	\N	\N	\N	\N	2026-04-22 08:24:01.008	2026-04-22 08:24:23.183	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
b195f892-0d9f-4023-94ea-e8e7a0eb489f	TW542218110160	建设 - 朝阳街道银城中路与丝绸路十字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	f1f95306-7ff9-4fc8-b817-b1984ff7d552	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.811	2026-04-21 06:50:21.811	2	2026-04-21 06:50:21.811	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
31a66f96-1631-4280-b410-66cc67fe2ea0	TW542218370174	建设 - 朝阳街道丝绸路与花田路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a063bf4e-af99-455f-a61f-06712390bd0f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.838	2026-04-21 06:50:21.838	2	2026-04-21 06:50:21.838	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
05cc661a-b5e8-4710-b6c4-626bd99b249a	TW542218030156	建设 - 朝阳街道成果路与龙凤路十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c6abd877-545e-410a-936b-5ea36454f1e4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.804	2026-04-21 06:50:21.804	2	2026-04-21 06:50:21.804	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
52724e25-d2c8-4ab8-9055-98002dfb4e68	TW542218050157	建设 - 朝阳街道成果路与龙凤路十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	088a48cc-75b7-440e-938c-73a32623584d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.806	2026-04-21 06:50:21.806	2	2026-04-21 06:50:21.805	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b0be08c4-741c-4cc9-8d56-534e48a6d5ab	TW542218120161	建设 - 朝阳街道丝绸路与成果路十字路口南侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1a74b270-7d7b-4c33-8f1c-274e62e1e979	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.813	2026-04-21 06:50:21.813	2	2026-04-21 06:50:21.813	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
75269e54-64c9-4037-b6fd-1d8d760b0b2f	TW542218140162	建设 - 朝阳街道丝绸路与银城中路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	acc145a0-2304-4074-960e-4f38e8ead1df	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.815	2026-04-21 06:50:21.815	2	2026-04-21 06:50:21.814	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
5873e34c-1128-45e9-ae85-c2e0a10ea8f3	TW542218160163	建设 - 朝阳街道丝绸路-成果路路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	59bdcb0e-188a-4d63-ae86-9cdd859606a6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.818	2026-04-21 06:50:21.818	2	2026-04-21 06:50:21.816	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
d050dca6-610d-44a7-a66e-56fe112bf090	TW542218190164	建设 - 九龙街道丝绸路与银城中路十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	40136b93-0d18-4020-a119-87e397b4dfde	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.82	2026-04-21 06:50:21.82	2	2026-04-21 06:50:21.819	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
22398f2d-a8bc-4693-986d-36501267a4c2	TW542218210165	建设 - 四川省广安市岳池县丝绸路东一段-成果路北侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	044ec8bb-ff41-41f4-88b4-d39c27f82fa0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.822	2026-04-21 06:50:21.822	2	2026-04-21 06:50:21.821	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a916ba0e-1292-4407-a55d-7586407bb78f	TW542218230166	建设 - 九龙街道银城东路与丝绸路十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	071395d8-c501-4e4f-b06a-83c95896798d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.824	2026-04-21 06:50:21.824	2	2026-04-21 06:50:21.823	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
24e5a3a3-ab44-4570-91e1-15899f8b8be5	TW542218250167	建设 - 朝阳街道银城东路与丝绸路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d8c5b4b5-20a4-4a01-9117-f27fdc470276	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.826	2026-04-21 06:50:21.826	2	2026-04-21 06:50:21.825	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b84c2c48-704f-4a94-82a0-0d131135ee30	TW542218260168	建设 - 九龙街道银城东路与丝绸路十北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	299202a4-e449-407b-9f11-c99b41e377b4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.827	2026-04-21 06:50:21.827	2	2026-04-21 06:50:21.827	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
09e14f40-4eeb-4dca-9ea0-2849e033693b	TW542218280169	建设 - 朝阳街道丝绸路与银城东十字路口路东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	cd0636b7-cf95-42c4-98f8-5fb3174afe85	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.829	2026-04-21 06:50:21.829	2	2026-04-21 06:50:21.828	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a49b9ca1-cdd0-4d5b-8b18-a06add1c76fd	TW542218300170	建设 - 九龙街道丝绸路东二段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5ec47c9e-cc83-4381-8b2d-f27ca87eaf5f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.831	2026-04-21 06:50:21.831	2	2026-04-21 06:50:21.83	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b8f3e546-914c-4313-aebb-cce0fd18b8e1	TW542218320171	建设 - 朝阳街道丝绸路与花田路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	fe1c4f23-a142-44c7-a280-a2a081c3f819	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.833	2026-04-21 06:50:21.833	2	2026-04-21 06:50:21.832	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
bed1ffdf-fc49-42e6-a28f-bb5a6cf5ca8b	TW542218360173	建设 - 九龙街道站前大道贝恩幼儿园十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bcc71915-b077-44b1-9af2-691e5f0631cc	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.836	2026-04-21 06:50:21.836	4	2026-04-21 06:50:21.836	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	2026-04-21 17:56:33.049	\N	completed	\N	\N	\N	pending		
008dbbd2-0db6-4b28-ab40-44d6e7d0ad95	TW542218390175	建设 - 九龙街道花田路与丝绸路十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	18dd368a-44a3-4540-b4ea-2f3bbb82eede	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.84	2026-04-21 06:50:21.84	2	2026-04-21 06:50:21.839	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
29a9057f-df2b-41e8-a627-215b3316b781	TW542218410176	建设 - 九龙街道花田与丝绸路十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ab992e36-ceb8-4f92-9e1d-e94be1fef7b4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.842	2026-04-21 06:50:21.842	2	2026-04-21 06:50:21.841	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
bdcc1428-6b9d-49a3-b6e7-deda613ce142	TW542218500181	建设 - 朝阳街道花田路与龙凤路十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d7de23be-eb48-40d1-85d1-af07d742bb5e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.851	2026-04-21 06:50:21.851	2	2026-04-21 06:50:21.85	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，支臂2:1m，法兰角度:180°，箱子方向:正面	
2768dece-7b79-4030-94ef-64fa82004b57	TW542218520182	建设 - 朝阳街道花田路与龙凤路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d3402891-df2f-4e32-8a5e-aeb991f3d989	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.853	2026-04-21 06:50:21.853	2	2026-04-21 06:50:21.852	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.9m，支臂2:2m，法兰角度:180°，箱子方向:正面	
28f132db-025d-4da6-a8b1-efcfb3dc14f0	TW542218460179	建设 - 朝阳街道成果路下段号翔凤学校后门	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	3a7ce10f-1524-4e90-b590-2763f4b70e56	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.847	2026-04-21 06:50:21.847	2	2026-04-21 06:50:21.847	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
31445510-370b-450c-b09e-6db0eee6d173	TW542218550184	建设 - 朝阳街道花田路与丝绸路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7fbc9739-39d8-4478-8a18-19c42325a6f9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.856	2026-04-21 06:50:21.856	2	2026-04-21 06:50:21.855	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.1m，支臂2:2.6m，法兰角度:180°，箱子方向:正面	
2a6e9b48-cb98-4485-a76d-daf39f797904	TW542218540183	建设 - 朝阳街道花田路与龙凤路十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4bb1a49d-a1a3-4d3b-aa90-fea1b0c4934d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.854	2026-04-21 06:50:21.854	2	2026-04-21 06:50:21.854	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
812ed6fa-32a0-46fe-9c51-9399d75eb167	TW542218570185	建设 - 朝阳街道花田路与丝绸路十字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4dddbb40-3988-4846-8f9e-23c6b54c2e9a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.858	2026-04-21 06:50:21.858	2	2026-04-21 06:50:21.857	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c29a9bfb-4ef9-4e8c-a8d7-cab2d13bb542	TW542218430177	建设 - 朝阳街道东城明珠栋南号前	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b37b7c11-d0df-4d2e-8ef9-451aad69cbc3	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.844	2026-04-21 06:50:21.844	2	2026-04-21 06:50:21.843	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
68182a1a-2716-4afb-9208-0c5e3c3c0d5d	TW542218590186	建设 - 九龙街道余家河大门右侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0aeb383d-371f-4f31-a20f-a1fbcad03fa1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.86	2026-04-21 06:50:21.86	2	2026-04-21 06:50:21.859	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
627fe1e2-9a77-430c-be53-894c02b2ea93	TW542218610187	建设 - 朝阳街道龙凤路四段公厕旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7cac8645-1dca-4d39-84b2-e90a442fbaeb	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.862	2026-04-21 06:50:21.862	2	2026-04-21 06:50:21.861	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b6f1152d-e98b-4b68-a171-c9ef5d93cf14	TW542218630188	建设 - 九龙街道龙鑫美湖湾西侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c31307eb-d2a6-4547-9a5b-d79ce3d9b13e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.863	2026-04-21 06:50:21.863	2	2026-04-21 06:50:21.863	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
6ff48bc7-908b-40e4-9226-a9fe8b5fe5dc	TW542218640189	建设 - 九龙街道丝绸路龙鑫美湖湾南侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a03616d3-7dd2-4554-bcad-96741811282a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.865	2026-04-21 06:50:21.865	2	2026-04-21 06:50:21.864	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
307be539-6aa4-4924-9bf2-76954484e49f	TW542218660190	建设 - 朝阳街道丝绸路凤腾龙玺北侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b2b3d658-b0cc-4362-a47e-5289338895fa	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.867	2026-04-21 06:50:21.867	2	2026-04-21 06:50:21.866	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
7e59377b-5f8d-4a5f-ba97-e065f0ba5627	TW542218680191	建设 - 朝阳街道龙湖北二路东球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	47140b4a-8a76-4ac6-8d12-aedb50ebb967	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.869	2026-04-21 06:50:21.869	2	2026-04-21 06:50:21.868	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
9d7fcdc6-26b6-4154-92fc-18b82512edbe	TW542218700192	建设 - 朝阳街道龙凤路四段与川师大十字路口枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	81e3fd06-30e3-475e-b1ef-eac2331b957f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.871	2026-04-21 06:50:21.871	2	2026-04-21 06:50:21.87	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
f5e03a5c-f562-4e84-99dc-39180f6cc171	TW542218720193	建设 - 朝阳街道凤腾龙玺西侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a9ef9790-0fb3-4a77-81cf-efb2cceefb5f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.872	2026-04-21 06:50:21.872	2	2026-04-21 06:50:21.872	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ebb912d7-4768-405b-ab04-0cc57b08be2b	TW542218730194	建设 - 九龙街道文创公园地下停车场入口球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0779a66b-ff21-4ad5-991f-e90a60b29dba	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.874	2026-04-21 06:50:21.874	2	2026-04-21 06:50:21.873	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ee9a70c1-e59e-4dfd-8d42-4ebd03404498	TW542218750195	建设 - 九龙街道广岳大道雍景湾旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a3f5a5d0-705d-4461-9a7e-8d2321d0b47d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.876	2026-04-21 06:50:21.876	2	2026-04-21 06:50:21.875	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
0c4a8875-a5f5-417d-91b5-c71861995f7f	TW542218770196	建设 - 九龙街道广岳大道雍景湾东侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9437acb6-09bc-49b4-8c7e-06bcac22a857	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.878	2026-04-21 06:50:21.878	2	2026-04-21 06:50:21.877	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
e59130c5-3983-4216-aab3-c71c36205bea	TW542218790197	建设 - 九龙街道广岳大道雍景湾对面	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	8669c5f2-250c-4cb6-abcb-ef902c8f19c8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.88	2026-04-21 06:50:21.88	2	2026-04-21 06:50:21.879	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
5b0b016b-88bb-41b8-8353-0203075b58bf	TW542218800198	建设 - 九龙街道广岳大道雍景湾丁字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	df1610c3-fd39-4e73-af4e-056b4e0b76d9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.881	2026-04-21 06:50:21.881	2	2026-04-21 06:50:21.88	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
2f9e1ff0-91e1-4b0c-92e9-bbdcfef6e281	TW542218820199	建设 - 九龙街道广岳大道文创公园丁字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	341f532e-505c-4c15-9ca1-f87e97aae88a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.883	2026-04-21 06:50:21.883	2	2026-04-21 06:50:21.882	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
4f31c1b7-a5d1-4880-9f3d-549f18667f69	TW542218840200	建设 - 九龙街道广岳大道与站前大道十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a51e76bb-b400-4a43-909a-b9e3edf9da82	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.885	2026-04-21 06:50:21.885	2	2026-04-21 06:50:21.884	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	是	pending	\N	\N	\N	\N	\N	\N	\N		
dd184bcb-3efc-482d-ada3-d1703068c7ba	TW542218860201	建设 - 九龙街道广岳大道与站前大道西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	46f399c1-9e20-4f5c-925b-b7afcacfbe35	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.887	2026-04-21 06:50:21.887	2	2026-04-21 06:50:21.886	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	是	pending	\N	\N	\N	\N	\N	\N	\N		
597b37ef-4319-4b38-93d1-a67f98379c47	TW542218880202	建设 - 九龙街道站前大道与广岳大道十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ae2e0b00-1061-4867-b961-89439ea41a85	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.888	2026-04-21 06:50:21.888	2	2026-04-21 06:50:21.888	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	是	pending	\N	\N	\N	\N	\N	\N	\N		
074b8dc9-c3e1-40fb-8aa5-bf80c3680f6e	TW542218890203	建设 - 九龙街道站前大道与广岳大道十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	32a56c34-9ed8-49ab-bee6-513b836a28ae	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.89	2026-04-21 06:50:21.89	2	2026-04-21 06:50:21.889	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	是	pending	\N	\N	\N	\N	\N	\N	\N		
f8451495-8736-4f66-bf0f-f92a7b6fa73c	TW542218910204	建设 - 九龙街道广岳大道与站前大道十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	92f508cc-f538-45e4-974e-129a089e5782	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.892	2026-04-21 06:50:21.892	2	2026-04-21 06:50:21.891	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	是	pending	\N	\N	\N	\N	\N	\N	\N		
55da6203-c521-43d1-b8b9-ab9ef572908d	TW542218930205	建设 - 九龙街道广岳大道与站前大道十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0bd1c140-eb58-4247-b3f3-932ba4f97b20	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.894	2026-04-21 06:50:21.894	2	2026-04-21 06:50:21.893	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	是	pending	\N	\N	\N	\N	\N	\N	\N		
9527d60e-3282-4dd3-bdf7-c94df066def9	TW20260422D65464DF	巴上草原入口001	【设备信息】\n位置: 广安区\n\n	FAULT_REPAIR	NORMAL	IN_PROGRESS	056b7365-116e-42df-8f28-0c2687751299	aa62bac0-30e3-4e06-9881-340248455f4d	aa62bac0-30e3-4e06-9881-340248455f4d	\N	2026-04-22 08:42:35.179	\N	\N	\N	\N	\N	\N	2026-04-22 08:30:53.418	2026-04-22 08:42:35.18	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
ab017509-6474-4466-8c52-5e98a5624fd4	TW542219200220	建设 - 九龙街道丝绸路第三幼儿园南侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	fbf52eff-f745-4f4e-909d-2ab09a71f0d1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.921	2026-04-21 06:50:21.921	2	2026-04-21 06:50:21.92	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
10a78a7d-75a7-4e9c-a5f3-057154f3e0bd	TW542218950206	建设 - 九龙街道文创公园游乐场入口球联	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	764fe4fa-ed6f-47a5-895c-0fb2551322c7	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.895	2026-04-21 06:50:21.895	2	2026-04-21 06:50:21.895	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b3c584ee-6b5f-41cb-85d3-25c441d1283e	TW542218960207	建设 - 九龙街道广岳大道至土门铺村丁字路口西侧以南枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	f5a9588f-e16c-4710-8646-324ac005618e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.897	2026-04-21 06:50:21.897	2	2026-04-21 06:50:21.897	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c63bf30f-3c5f-4534-9705-95db1e12754f	TW542218980208	建设 - 九龙街道广岳大道至土门铺村南侧以西枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	2e0dbf5f-92c9-427c-ab1a-6469c1aa296b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.899	2026-04-21 06:50:21.899	2	2026-04-21 06:50:21.898	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
5b091f6c-bcaa-4cd2-af15-873b58006c3b	TW542219000209	建设 - 九龙街道广岳大道至土门铺村东侧以东枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9d9355a5-ded2-4b5d-9cd9-8dd7d7d608ed	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.901	2026-04-21 06:50:21.901	2	2026-04-21 06:50:21.9	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
2370abb4-a3ac-474f-b242-c1fda6a28f8b	TW542219020210	建设 - 九龙街道站前大道-锦绣路路口南侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b78e6f6d-045e-401e-aecc-2e66929c8718	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.903	2026-04-21 06:50:21.903	2	2026-04-21 06:50:21.902	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a83fe089-1b12-4b98-a903-a0e86e0d9618	TW542219040211	建设 - 九龙街道站前大道上段-锦绣路路口北侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ae252c2f-dd9e-4a65-ae23-69181c17a275	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.904	2026-04-21 06:50:21.904	2	2026-04-21 06:50:21.904	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
20691190-440e-41e9-b3cb-5bb66408cf42	TW542219050212	建设 - 九龙街道学苑路-锦绣路路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bbc17cb4-f823-4bcd-bdfe-c35b95db785f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.906	2026-04-21 06:50:21.906	2	2026-04-21 06:50:21.905	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
272d6eb4-fc8b-492d-bfa9-938e8ac3ee11	TW542219090214	建设 - 九龙街道站前大道贝恩幼儿园十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9af9c229-816a-486d-aa55-3cc16c4f501a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.91	2026-04-21 06:50:21.91	4	2026-04-21 06:50:21.909	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	2026-04-21 17:56:33.053	\N	completed	\N	\N	\N	pending		
18cca118-fa5d-416d-bbff-b00206c4082c	TW542219530239	建设 - 九龙街道东湖路号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	f5e29cc2-05af-436e-9845-d64405529714	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.954	2026-04-21 06:50:21.954	2	2026-04-21 06:50:21.953	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，法兰角度:90°，箱子方向:正面	
3003288a-2e1b-4966-9260-2a1d30b59767	TW542219550240	建设 - 九龙街道荣耀城北侧河边	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b45bc19a-dfe1-4c84-80f1-3254bea56eb6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.956	2026-04-21 06:50:21.956	2	2026-04-21 06:50:21.955	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.2m，支臂2:周长42m	
7c56db01-311d-4312-a452-2e5da7305326	TW542219560241	建设 - 花园镇花园路自生桥东侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e4d5dd11-6640-463c-9251-1d7d865d428d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.957	2026-04-21 06:50:21.957	2	2026-04-21 06:50:21.957	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.5m，支臂2:1m，法兰角度:180°，箱子方向:正面	
9ed807f6-d25b-49e4-b469-3192c8465b6e	TW542220010266	建设 - 九龙街道九龙堰村组号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9de57ec2-e522-45ba-b7e0-029c0fe30f27	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.002	2026-04-21 06:50:22.002	2	2026-04-21 06:50:22.001	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
52650102-0b0b-42ea-b677-55b543f23b67	TW20260422DC3DE9AC	广花路与苟梭路口1个枪机	【设备信息】\n位置: 广安区\n\n	FAULT_REPAIR	NORMAL	IN_PROGRESS	04623a01-f9d3-4e64-a3a5-0f582cabd68d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	f7a717e6-1c23-410f-b01a-73e96f01c9d4	\N	2026-04-22 13:46:50.939	\N	\N	\N	\N	\N	\N	2026-04-22 13:46:30.04	2026-04-22 13:46:50.94	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N		
4975d376-a80a-4756-be8b-a323255ec3d8	TW542219460235	建设 - 朝阳街道滨河东路与翔凤大道十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a154db1f-ba0f-4ece-acae-6bb6705d0489	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.947	2026-04-21 06:50:21.947	2	2026-04-21 06:50:21.946	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ca89f500-fa68-4e3c-be75-61af093669c5	TW542219370230	建设 - 九龙街道学苑路-锦绣路路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e14b403d-7b99-4e52-a96b-cf40469dfff2	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.938	2026-04-21 06:50:21.938	2	2026-04-21 06:50:21.937	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
1067e799-80f6-4cbc-976b-47f5b174bac6	TW542219220221	建设 - 朝阳街道丝绸路御府北侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7c98733f-4478-4799-ac93-c2e63a3e317b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.923	2026-04-21 06:50:21.923	2	2026-04-21 06:50:21.922	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
0a027676-71e3-4c19-b923-02d83f097b75	TW542219240222	建设 - 岳池县九龙街道丝绸路御府小区高位	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ce31a3ea-1de1-450f-850a-9e1ea15bcbb6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.924	2026-04-21 06:50:21.924	2	2026-04-21 06:50:21.924	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
fb9c5808-a7c2-4f23-a03c-9191f6ec705f	TW542219250223	建设 - 九龙街道余家河大门左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b711563e-1f86-40c0-affa-fe96aa9c7328	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.926	2026-04-21 06:50:21.926	2	2026-04-21 06:50:21.925	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c457b2f6-6f69-43c5-b70f-d662a3e61257	TW542219270224	建设 - 朝阳街道川师大七中幼儿园大门旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a9f5e044-f312-4033-a9c4-efaadbc63254	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.928	2026-04-21 06:50:21.928	2	2026-04-21 06:50:21.927	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
6c9122b3-1e22-41f4-bc04-fb6856658774	TW542219290225	建设 - 朝阳街道川师大东侧对面	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e7178e98-95eb-47f3-9968-4bca9e259129	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.929	2026-04-21 06:50:21.929	2	2026-04-21 06:50:21.929	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
02e5ef3c-2228-407d-9aa1-39d6b8a3f06e	TW542219300226	建设 - 朝阳街道川师大东侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5757122f-4060-4cd5-8ffc-0b1fef001428	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.931	2026-04-21 06:50:21.931	2	2026-04-21 06:50:21.93	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
062cc72a-6576-48fd-a2e3-9c8f1fe43f60	TW542219320227	建设 - 朝阳街道川师大北门对面	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	da110879-3ba1-4326-a007-c56a76ef18b5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.933	2026-04-21 06:50:21.933	2	2026-04-21 06:50:21.932	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
d3b2bfc9-58a6-4741-b544-e7b4025bcf9e	TW542219340228	建设 - 九龙街道丝绸路至土门铺村西侧以南枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7316944a-8401-4a4c-a4ea-22fce95c09c6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.935	2026-04-21 06:50:21.935	2	2026-04-21 06:50:21.934	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c21f5913-53f6-45ad-b340-12e49c2e42f7	TW542219360229	建设 - 九龙街道丝绸路至土门铺村美湖湾西侧以北枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a627494a-2734-4a4d-8365-26ab96510821	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.937	2026-04-21 06:50:21.937	2	2026-04-21 06:50:21.936	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
763b29ac-5a46-49c9-a7db-9183be2d0e06	TW542219390231	建设 - 九龙街道丝绸路与土门铺村十字路口北侧以西枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	72b37f9d-d5d6-479b-8fdf-f4a941ca6349	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.94	2026-04-21 06:50:21.94	2	2026-04-21 06:50:21.939	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
e555a89d-33c8-4cfb-9573-7d76a1716ba1	TW542219410232	建设 - 九龙街道龙湖大道-锦绣路路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9505208f-1966-44eb-be61-61eaa4f6fb79	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.942	2026-04-21 06:50:21.942	2	2026-04-21 06:50:21.941	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ceb700a0-7357-438a-b852-ea7173109a18	TW542219480236	建设 - 九龙街道滨河东路与翔凤大道十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d2a84e8a-95c7-493d-a16d-f798db4669f8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.949	2026-04-21 06:50:21.949	2	2026-04-21 06:50:21.948	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
faee12ac-1c71-447f-891d-5026ac1f547a	TW542219500237	建设 - 九龙街道翔凤大道号前	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7edbe08f-62bc-4d11-9fc1-5b1bef703970	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.95	2026-04-21 06:50:21.95	2	2026-04-21 06:50:21.95	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a5910be3-d3e5-4643-b9b3-7c61f54c0d43	TW542219510238	建设 - 九龙街道翔凤大道与广岳大道十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	8290e529-86f7-47ab-9d92-9e7f5007c3d9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.952	2026-04-21 06:50:21.952	2	2026-04-21 06:50:21.951	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
dc38b869-c0e1-4317-a57a-11e6c477c8f1	TW542219810255	建设 - 九龙街道花园路东一路号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9c58c29d-e644-44fb-aac0-d5cd95bbd915	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.982	2026-04-21 06:50:21.982	2	2026-04-21 06:50:21.981	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
622002af-c82a-40e5-9e1e-57f864d75878	TW542219900260	建设 - 九龙街道花园路号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5a9c4a91-59b5-4525-a574-19fa55edeb85	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.991	2026-04-21 06:50:21.991	2	2026-04-21 06:50:21.99	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.9m，支臂2:0.7m，法兰角度:180°，箱子方向:正面	
218f9b6b-81e5-4a34-b5af-b6a7dc6bd8d5	TW542219640245	建设 - 花园镇花园路号旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	999a6a5d-e71d-47aa-abea-6082c3d5b0b4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.965	2026-04-21 06:50:21.965	2	2026-04-21 06:50:21.964	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.5m，支臂2:1m，法兰角度:180°，箱子方向:正面	
f7a8969d-ec5a-4fa6-b9b4-a2b3ffc7a90e	TW542219650246	建设 - 花园镇东湖路桥头东侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	089614e8-edcf-43bd-ad51-c953c00dd01b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.966	2026-04-21 06:50:21.966	2	2026-04-21 06:50:21.965	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:2m，法兰角度:180°，箱子方向:正面	
ed6a1a5d-a2f1-4842-82d8-10c745bba41d	TW542219670247	建设 - 花园镇东湖路243号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	faba6747-ea7d-4fe7-afad-aa689b91aad6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.968	2026-04-21 06:50:21.968	2	2026-04-21 06:50:21.967	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:90°，箱子方向:正面	
2b342206-f718-45e5-8dd0-1155628591f9	TW542219760252	建设 - 九龙街道滨河西路声纳旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e8430e29-02fd-4096-ac3f-6d9b7a6edbba	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.977	2026-04-21 06:50:21.977	2	2026-04-21 06:50:21.976	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:90°，箱子方向:正面	
3c3e95bb-3e56-4334-b558-a13cb340cf98	TW542219780253	建设 - 九龙街道东湖路号附号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9130828e-10ab-49d7-9002-981bce723d2c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.979	2026-04-21 06:50:21.979	2	2026-04-21 06:50:21.978	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:3m，法兰角度:180°，箱子方向:正面	
8c483c4b-3f59-4fc9-9555-4787b17ad2c0	TW542219790254	建设 - 九龙街道花园路东一路55号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	f03da56f-3a0f-4ee2-abd9-61e0840edb98	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.98	2026-04-21 06:50:21.98	2	2026-04-21 06:50:21.98	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:侧面	
d831ae2b-f4b9-4bd8-91b8-16516f2cae5a	TW542219830256	建设 - 九龙街道东湖广场球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ac3ee221-bda2-481f-b119-e3198e054926	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.984	2026-04-21 06:50:21.984	2	2026-04-21 06:50:21.983	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.5m，支臂2:球机m，法兰角度:90°，箱子方向:正面	
499c8437-030f-4250-a355-f12f1adbfab6	TW542219850257	建设 - 九龙街道东湖路151号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d264bf61-01f8-49d6-85fc-ee3cadca1d4a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.986	2026-04-21 06:50:21.986	2	2026-04-21 06:50:21.985	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:90°，箱子方向:正面	
50b351cd-4e9a-4447-9b4f-191081da355f	TW542219860258	建设 - 九龙街道花园路假日绿洲	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d945641d-0f1b-4efa-8b15-08a81aeecd09	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.987	2026-04-21 06:50:21.987	2	2026-04-21 06:50:21.987	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.5m，法兰角度:90°，箱子方向:正面	
1b10d5a5-cf3d-4b2b-b560-69a164f0c18d	TW542219920261	建设 - 九龙街道花园路东一段3号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	56354adf-a64c-4527-b3cd-01d2f1bd5089	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.993	2026-04-21 06:50:21.993	2	2026-04-21 06:50:21.992	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:90°，箱子方向:正面	
aff4f6bd-2942-472c-bd66-c4aabde50004	TW542219710249	建设 - 朝街道翔凤大道号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c1027a10-f8ef-403d-9372-d291855e83f8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.972	2026-04-21 06:50:21.972	2	2026-04-21 06:50:21.971	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
daa1f30e-bc8c-42d5-836c-f03465c15d29	TW542219940262	建设 - 九龙街道花园路290号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	88ca363f-7ca2-4bce-80a8-16fc2fa2732d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.995	2026-04-21 06:50:21.995	2	2026-04-21 06:50:21.994	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:2m，法兰角度:180°，箱子方向:正面	
35758517-441f-4426-be77-814884b6b67a	TW542219950263	建设 - 九龙街道花园路东一段8号岳池米粉大门旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a34f5e4b-d41c-45bc-b387-e624de8859b9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.996	2026-04-21 06:50:21.996	2	2026-04-21 06:50:21.996	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2m，法兰角度:90°，箱子方向:正面	
5ec7d546-f2a3-4b1c-8f82-44c2dd1a4766	TW542219690248	建设 - 九龙街道翔凤大道与银城大道十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	592c7d4e-0b23-4dad-b499-2b734e50338a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.97	2026-04-21 06:50:21.97	2	2026-04-21 06:50:21.969	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.5m，支臂2:0.5m，法兰角度:180°，箱子方向:正面	
73458059-fd1b-489b-982a-cea9d45610c0	TW542219730250	建设 - 朝阳街道滨河东路东二段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	18e20df4-47dc-4e5c-a96f-c4d4fce81f9a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.973	2026-04-21 06:50:21.973	2	2026-04-21 06:50:21.973	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b0f689d6-4572-453b-bc4e-897b55fe649e	TW542219740251	建设 - 九龙街道滨河东路东二路号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d63a6c46-d1e6-485e-8888-0ca2e8a1aed2	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.975	2026-04-21 06:50:21.975	2	2026-04-21 06:50:21.974	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
46c9ade5-2ff6-440b-8a91-e54e2a386c7c	TW542219970264	建设 - 九龙街道九龙大街号文星小学	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6698806b-3011-4f61-bbd9-9145d889ae28	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.998	2026-04-21 06:50:21.998	2	2026-04-21 06:50:21.998	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
e8f93a51-4914-48fb-8371-81e3137de715	TW542220120272	建设 - 朝阳街道九龙大街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ab4ee71a-cfec-44f9-a974-f450ffd78d20	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.013	2026-04-21 06:50:22.013	2	2026-04-21 06:50:22.012	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c4fc7035-b05b-426c-90c0-21b42a43e137	TW542220030267	建设 - 九龙街道师范街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0edb3f8b-2741-4d49-aa58-c2e239348673	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.004	2026-04-21 06:50:22.004	2	2026-04-21 06:50:22.003	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
ef36de70-ff6f-4397-9161-d276aff6fdd7	TW542220070269	建设 - 九龙街道花园路号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	2cebca0b-344f-466b-ac55-eae3fcfee098	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.007	2026-04-21 06:50:22.007	2	2026-04-21 06:50:22.007	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.9m，支臂2:0.7m，法兰角度:180°，箱子方向:正面	
173b26cf-f8be-4a43-8d1c-7516b24a35a7	TW542220100271	建设 - 九龙街道光明街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	39f2b582-68da-4c94-afc3-ba11911cd18a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.011	2026-04-21 06:50:22.011	2	2026-04-21 06:50:22.01	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.2m，法兰角度:90°，箱子方向:正面	
7913b0b2-3e4e-4457-94df-c0ae9b53261b	TW542220220278	建设 - 街道成果路与银城大道丁字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	17b67cd9-3fce-4cfd-858b-7631a23ab16f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.023	2026-04-21 06:50:22.023	2	2026-04-21 06:50:22.022	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.1m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
58698aea-8dc6-4a12-9d76-aa21c0dc55ec	TW542220240279	建设 - 朝阳街道银城大道与银城中路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	30cd7eff-55d5-46cd-9d15-7c1af9024f5f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.025	2026-04-21 06:50:22.025	2	2026-04-21 06:50:22.024	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:180°，箱子方向:正面	
de69a783-39d6-4387-a1dc-188c71274943	TW542220260280	建设 - 朝阳街道银城大道与银城中路十字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c6790bcc-f8f1-45eb-8a94-43feb51f28ca	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.027	2026-04-21 06:50:22.027	2	2026-04-21 06:50:22.026	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.5m，支臂2:2m，法兰角度:180°，箱子方向:正面	
48b41b9b-0fd1-408e-bc39-47b0939e81b1	TW542220300282	建设 - 朝阳街道银城中路公园三号1号门旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	223f1376-9534-4574-b42e-c142c4e9f0c7	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.03	2026-04-21 06:50:22.03	2	2026-04-21 06:50:22.03	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:180°，箱子方向:正面	
750a7d61-291b-4cf2-8c96-eed24b577fcd	TW542220310283	建设 - 朝阳街道成果路与银城大道丁字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	63ed32d7-286d-4dfd-887a-3b84d3c95d60	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.032	2026-04-21 06:50:22.032	2	2026-04-21 06:50:22.031	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.2m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
e362f31e-2a40-4d0c-8459-9ee631f4c1ec	TW542220330284	建设 - 朝阳街道翔凤学校大门左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d8449c3a-f814-427e-80d4-a5149b1eadf7	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.034	2026-04-21 06:50:22.034	2	2026-04-21 06:50:22.033	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.8m，支臂2:1.8m，法兰角度:180°，箱子方向:正面	
c84f475b-0541-482c-8d2b-4111e1c29bf6	TW542220350285	建设 - 朝阳街道银城中路与龙凤路十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	547d793a-0a95-4670-8396-2f0eb51305c1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.036	2026-04-21 06:50:22.036	2	2026-04-21 06:50:22.035	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.5m，支臂2:2.2m，法兰角度:180°，箱子方向:正面	
678713e2-fb7a-41e1-9e6a-4d546e366935	TW542220370286	建设 - 朝阳街道银城中路与龙凤路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	dca13ad5-9a63-4c62-8a88-e7e219015e11	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.038	2026-04-21 06:50:22.038	2	2026-04-21 06:50:22.037	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2m，支臂2:3.5m，法兰角度:180°，箱子方向:正面	
0c041cc1-a4ae-43a9-9f66-403f56aa7469	TW542220390287	建设 - 朝阳街道龙凤路与银城中路十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	15aad2b9-23ac-4bd1-8ad9-d8a5d463ab52	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.04	2026-04-21 06:50:22.04	2	2026-04-21 06:50:22.039	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
0228325f-545c-4250-bed1-62ab3025199e	TW542220430289	建设 - 朝阳街道银城中路与龙凤路十字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ea03337c-3fd1-481b-91b0-73494f978c21	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.043	2026-04-21 06:50:22.043	2	2026-04-21 06:50:22.043	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:1.7m，法兰角度:180°，箱子方向:正面	
1f70cb26-df13-4c70-b1ee-b7e345f68117	TW542220210277	建设 - 朝阳街道银城大道与成果路丁字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e607c323-736d-47f0-8dd9-d03e56384b2c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.021	2026-04-21 06:50:22.021	2	2026-04-21 06:50:22.021	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
e2022527-b707-42c3-b47a-2b543dcbf2c9	TW542220140273	建设 - 朝阳街道龙庭御景南--商铺	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	17466bb5-4061-4478-899f-01af342e1893	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.015	2026-04-21 06:50:22.015	2	2026-04-21 06:50:22.014	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
72ab299d-ef2e-40e4-9b32-899eb7f9f612	TW542220150274	建设 - 朝阳街道丝绸路与成果路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	edd0c79a-63f6-4483-98eb-97cec41fbbb6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.016	2026-04-21 06:50:22.016	2	2026-04-21 06:50:22.016	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
e3405cbc-37a3-408c-957f-3703627b4eb0	TW542220170275	建设 - 九龙街道丝绸路东一段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1b22993c-3bf9-4bca-91fa-83aa7b971b26	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.018	2026-04-21 06:50:22.018	2	2026-04-21 06:50:22.017	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
e3cb8cff-be06-41f2-8e19-90fda58edc23	TW542220190276	建设 - 九龙街道丝绸路-成果路路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6e1723cb-5c14-4c47-9f60-04f9ae3632ac	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.02	2026-04-21 06:50:22.02	2	2026-04-21 06:50:22.019	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
afeb407a-94a0-4a77-b627-fb6155e9a5c2	TW542220750306	建设 - 九龙街道龙湖公园南球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9402110b-46fd-4f81-bc55-7b147351c5b9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.076	2026-04-21 06:50:22.076	2	2026-04-21 06:50:22.075	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b3c8e9c6-bbf1-46fa-80e6-c94755fc8a79	TW542220590298	建设 - 九龙街道翔凤大道-建设路东一段南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1e1c46c6-e054-4e95-9ea3-e943e0c39723	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.059	2026-04-21 06:50:22.059	2	2026-04-21 06:50:22.059	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:90°，箱子方向:正面	
fb215340-6207-4e99-b7df-d8cc6923a149	TW542220600299	建设 - 九龙街道小东街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	f9879a34-80af-43b7-b44e-80f23a252277	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.061	2026-04-21 06:50:22.061	2	2026-04-21 06:50:22.06	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1m，法兰角度:90°，箱子方向:侧面	
ea320052-5591-416d-acea-3258832bcc4a	TW542220620300	建设 - 九龙街道广岳大道与翔凤大道十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	52f5e2aa-c8cf-47b4-a72c-011003a40876	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.063	2026-04-21 06:50:22.063	2	2026-04-21 06:50:22.062	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2m，法兰角度:90°，箱子方向:正面	
def7d28f-c9b6-48cf-b1fc-433b4a61ff2d	TW542220460291	建设 - 朝阳街道银城大道-健康路南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	29ec9707-2fad-4665-bfa0-772c850c0bb0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.047	2026-04-21 06:50:22.047	2	2026-04-21 06:50:22.047	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:0.8m，法兰角度:180°，箱子方向:正面	
9e1d12f1-a009-482d-b5e1-41c730ecfa03	TW542220530295	建设 - 朝街道银城大道银城大道-健康路南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9fc091cb-e2cf-4a08-beb4-540869ec8c71	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.054	2026-04-21 06:50:22.054	2	2026-04-21 06:50:22.053	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:180°，箱子方向:正面	
a4f0f474-e009-4eb2-97ad-04f9fd4d1536	TW542220480292	建设 - 朝阳街道翔凤大道与银城大道十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5b70361d-c401-4934-8f0b-201f26863ee0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.049	2026-04-21 06:50:22.049	2	2026-04-21 06:50:22.048	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
6fda4314-459a-41d2-8e69-2a17a5646efd	TW542220550296	建设 - 九龙街道银城中路东段号旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4af2c18e-aa34-4095-afad-7f0e35dd291c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.056	2026-04-21 06:50:22.056	2	2026-04-21 06:50:22.055	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
716d88c4-6f46-49cd-bc78-12f543bc7734	TW542220740305	建设 - 朝阳街道九龙大街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6c7316b9-e022-4499-9236-bbd45bbb33ba	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.075	2026-04-21 06:50:22.075	2	2026-04-21 06:50:22.074	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
678cd228-c063-47b0-aa7c-3db90ceba8ee	TW542220500293	建设 - 朝阳街道翔凤大道号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7ed97e55-5030-4e65-bd81-7bd4f519b514	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.051	2026-04-21 06:50:22.051	2	2026-04-21 06:50:22.05	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
64db4996-8d38-434b-abc8-1ede07eba2bb	TW542220570297	建设 - 九龙街道银城中路号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ab6c68ca-3172-4718-b908-0460746f93a8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.058	2026-04-21 06:50:22.058	2	2026-04-21 06:50:22.057	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
4d2944e0-c9e7-4ea1-b67c-6bdf930bbe89	TW542220640301	建设 - 九龙街道新风路新风幼儿园	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9d5c114b-563b-4c10-8466-1f74edda5e68	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.066	2026-04-21 06:50:22.066	2	2026-04-21 06:50:22.064	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
d8764b34-5a02-4f80-9dc6-1357e46aa562	TW542220680302	建设 - 朝阳街道综治中心旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ea924f01-8ed3-40cb-9caf-57bc2736caee	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.069	2026-04-21 06:50:22.069	2	2026-04-21 06:50:22.068	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
398d3e19-e372-4eae-af0b-88a6375e9e8a	TW542220700303	建设 - 九龙街道九龙大街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	3a65ade8-f027-4662-9387-412ae793b6b5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.071	2026-04-21 06:50:22.071	2	2026-04-21 06:50:22.07	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
9bbff59b-3547-4aa9-82dd-7dea0b505bd9	TW542220720304	建设 - 九龙街道翔凤大道与滨河东路十字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	71235818-9d8d-4fa6-9e30-629e3e152d16	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.073	2026-04-21 06:50:22.073	2	2026-04-21 06:50:22.072	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
dafc10fa-5e17-404b-b96e-a5642c9bc8c4	TW542220840311	建设 - 九龙街道银城大道-林角大道球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7acb817c-3c1c-4a1e-a6a9-21fb3220e949	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.085	2026-04-21 06:50:22.085	2	2026-04-21 06:50:22.084	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
1d6bf977-4fc9-4313-9088-0a0020ae0f47	TW542220860312	建设 - 九龙街道银城大道-龙藏大道球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	dd1b0cb3-f5c9-425a-bf65-1780c33dd171	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.087	2026-04-21 06:50:22.087	2	2026-04-21 06:50:22.086	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
4f2a1743-2393-41d0-b976-23c0e2548a76	TW542220810309	建设 - 九龙街道龙湖东一路党校球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5a4edd1e-9233-4795-9661-a2b8bd54cb91	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.081	2026-04-21 06:50:22.081	2	2026-04-21 06:50:22.081	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
38ba9bc1-df59-4378-ba48-cf7c00c02948	TW542221270334	建设 - 朝阳街道龙凤路与花田路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1c1c6514-67de-41a9-9a87-528969af1bef	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.128	2026-04-21 06:50:22.128	2	2026-04-21 06:50:22.127	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:4m，支臂2:1.3m，法兰角度:180°，箱子方向:正面	
6e1dd16d-41ef-456e-8b84-3ebf931baba6	TW542221290335	建设 - 朝阳街道龙凤路与花田路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e897087b-b33a-41aa-9291-144d7ea8f19e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.129	2026-04-21 06:50:22.129	2	2026-04-21 06:50:22.129	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:0.8m，法兰角度:180°，箱子方向:正面	
4934f82e-2062-412f-9e88-9487d7c324b5	TW542221250333	建设 - 朝阳街道龙凤路与花田路十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	97aa0ef9-e789-4081-8792-7fcea8eb5244	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.126	2026-04-21 06:50:22.126	2	2026-04-21 06:50:22.125	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，支臂2:0.8m，法兰角度:180°，箱子方向:正面	
aaef346c-f004-4bd1-a988-d4f96a2e31b4	TW542220880313	建设 - 九龙街道银城大道-广岳大道球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d3ae3fd9-14be-4b86-898f-ef56a207d504	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.089	2026-04-21 06:50:22.089	2	2026-04-21 06:50:22.088	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
dec7a239-2fae-4c95-b4b3-860291429724	TW542220900314	建设 - 朝阳街道银城大道-龙湖东路西球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6f09d510-ce8f-4ac6-b8f2-72a0ffd94d88	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.091	2026-04-21 06:50:22.091	2	2026-04-21 06:50:22.09	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
605478c7-027c-4915-b7e0-e1f273c16ea8	TW542220930315	建设 - 朝阳街道银城大道-龙湖东路东球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	740062be-ae3e-4253-bee8-e2f48070cd1c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.094	2026-04-21 06:50:22.094	2	2026-04-21 06:50:22.093	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
68a1244c-d54e-4e61-a32e-d66eff0b2bf2	TW542220950316	建设 - 朝阳街道龙湖东一路-银城大道北球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	96058c08-0f6c-4f46-9fcb-0e4d6f2e8035	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.095	2026-04-21 06:50:22.095	2	2026-04-21 06:50:22.095	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
99ecdf2e-4ccb-45a1-bb0b-22235f1a495f	TW542221170329	建设 - 朝阳街道龙湖观澜东门旁枪	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0dca5c4e-7ce7-4cb6-ae69-74b3ff734741	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.118	2026-04-21 06:50:22.118	2	2026-04-21 06:50:22.117	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
60dcb8c1-667a-4890-a10a-f2feedf3fd18	TW542221190330	建设 - 朝阳街道龙湖公园广场	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a7230978-c864-441b-a655-e4ebf724c3c4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.12	2026-04-21 06:50:22.12	2	2026-04-21 06:50:22.119	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
95303dcb-1561-4162-9a21-94d7c6b8c650	TW542220820310	建设 - 九龙街道龙湖南路二段-龙湖东路西球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7af3815d-3c84-4b2d-a55d-a4f4a1c148d8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.083	2026-04-21 06:50:22.083	2	2026-04-21 06:50:22.082	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
d7db7cc2-5677-42a1-be28-b0a5031d65a9	TW542221600353	建设 - 朝阳街道站前大道与银城大道十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	680cfcfe-3204-4032-a15f-7a1567f89fbd	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.161	2026-04-21 06:50:22.161	2	2026-04-21 06:50:22.16	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
75878257-b7d1-4bc5-b987-ed3b973582a4	TW542221620354	建设 - 朝阳街道银城大道-龙湖西路东球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d60b62f1-5123-473d-81bd-7090f4aa9d44	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.163	2026-04-21 06:50:22.163	2	2026-04-21 06:50:22.162	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ded2ebab-aea1-477e-8b56-a5ae24a40bb7	TW542221300336	建设 - 朝阳街道站前大道与龙凤路十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1dcc9e44-b591-4fab-a7ec-4f6c0d295de7	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.131	2026-04-21 06:50:22.131	2	2026-04-21 06:50:22.13	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
f7382274-699c-4502-90b4-7dbc97152ec9	TW542221320337	建设 - 朝阳街道站前大道与龙凤路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	83b00cd8-1218-48be-a0ef-e6cf0752b6ca	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.133	2026-04-21 06:50:22.133	2	2026-04-21 06:50:22.132	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
3c73687c-00a7-4205-960a-0695c4292d8e	TW542221340338	建设 - 朝阳街道站前大道与龙凤路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5e6fbf77-3a25-4ffc-a1e5-7abec33722be	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.135	2026-04-21 06:50:22.135	2	2026-04-21 06:50:22.134	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a6af27ff-ba08-4c26-ab72-827ac8328649	TW542221360339	建设 - 朝阳街道香水湾东门旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	167960b5-e0b5-4840-beff-f3e4453683e9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.136	2026-04-21 06:50:22.136	2	2026-04-21 06:50:22.136	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
57073d2f-64b6-4533-97c1-13078c52d20b	TW542221370340	建设 - 朝阳街道御府东侧小区	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5f94d8de-6959-49c4-b7e9-1f6557fdef90	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.138	2026-04-21 06:50:22.138	2	2026-04-21 06:50:22.137	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
0ad8a5de-5303-4d6a-9e3f-276fd01b2d6e	TW542221390341	建设 - 朝阳街道香水湾东侧大门对面桥头旁	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6c0f970b-266a-47f6-99d9-340374efe66d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.14	2026-04-21 06:50:22.14	2	2026-04-21 06:50:22.139	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
31a79c3e-d87e-4131-9adb-7f1f274f9a46	TW542221410342	建设 - 朝阳街道站前大道与龙凤路十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d80ad5e8-c8a5-4b1a-969f-31f935d04498	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.142	2026-04-21 06:50:22.142	2	2026-04-21 06:50:22.141	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
5e8fc47d-4469-4ac3-89ad-3df8abca5573	TW542221420343	建设 - 朝阳街道站前大道与龙凤路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	80d4feeb-a1ff-4513-b604-907e84579292	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.143	2026-04-21 06:50:22.143	2	2026-04-21 06:50:22.142	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
d583ec34-02d6-4b34-a1a1-40d45ca87602	TW542221440344	建设 - 朝阳街道站前大道与龙凤路十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	aa1af8d2-54d5-4f07-be27-001c5080365d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.145	2026-04-21 06:50:22.145	2	2026-04-21 06:50:22.144	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
29dc2b52-f4ff-4bfe-8a18-8ed907483d92	TW542221460345	建设 - 朝阳街道站前大道与龙凤路十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0f02a760-b511-4410-8e67-0c3c93c8ef58	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.147	2026-04-21 06:50:22.147	2	2026-04-21 06:50:22.146	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
1bf045a4-ebc6-4e8b-8b12-99df41ca278e	TW542221480346	建设 - 朝阳街道站前大道与龙凤路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7d61b444-8c6d-4952-8a16-54a24d93acfe	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.148	2026-04-21 06:50:22.148	2	2026-04-21 06:50:22.148	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
d55f0ba0-1168-460d-a373-26911729a804	TW542221530349	建设 - 朝阳街道站前大道与银城大道十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4a3173bd-822d-4482-80f6-edca0dba334c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.154	2026-04-21 06:50:22.154	2	2026-04-21 06:50:22.153	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
3d928f96-fcdc-4e57-a1ac-9cecb61d1bb9	TW542221550350	建设 - 朝阳街道银城大道-站前大道东球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5e960024-73f6-4de7-b063-dc04cb9a81ba	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.156	2026-04-21 06:50:22.156	2	2026-04-21 06:50:22.155	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a1ecd62d-90f6-4558-aee3-523b00b0140f	TW542221570351	建设 - 朝阳街道银城大道-龙湖西路西球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a52ab81a-b736-4f1a-b66a-c246efa6b968	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.158	2026-04-21 06:50:22.158	2	2026-04-21 06:50:22.157	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
69b400f0-2375-4bfd-89b0-4ff22c220dc7	TW542221590352	建设 - 九龙街道龙湖西路-银城大道北球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0024c596-d3d1-437a-9fb9-104e693bcb81	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.159	2026-04-21 06:50:22.159	2	2026-04-21 06:50:22.159	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c77305d0-9fb9-4a7c-a43d-721bda5a6525	TW542221640355	建设 - 朝阳街道银城大道-龙湖大道西球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	2debc032-0833-4bb1-9c9d-02c70ec8246d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.165	2026-04-21 06:50:22.165	2	2026-04-21 06:50:22.164	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
55c075a1-363b-4e40-996f-b4d1615d18c5	TW542221660356	建设 - 朝阳街道龙湖大道-银城大道北球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5d1acb47-1166-4d1f-b177-594c3cd4b89e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.167	2026-04-21 06:50:22.167	2	2026-04-21 06:50:22.166	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
2024ef78-13d5-4eb2-8dff-8a98dc0a5900	TW542221680357	建设 - 朝阳街道银城大道-龙湖大道东东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5f63f446-fa36-4209-bb6b-d5d5212eb5d6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.168	2026-04-21 06:50:22.168	2	2026-04-21 06:50:22.168	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
bb17ea5c-9098-413f-9d69-128911b82a8e	TW542221820365	建设 - 朝阳街道花田路与银城大道丁字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	f9212045-86fa-4c35-87f2-ecdcd0508bcd	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.183	2026-04-21 06:50:22.183	2	2026-04-21 06:50:22.182	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.8m，支臂2:1m，法兰角度:180°，箱子方向:正面	
330ef297-7f5b-45bb-b5c0-467c387f622a	TW542220960317	建设 - 九龙街道龙湖北路二段-龙湖东一路西球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	2abec735-798b-457b-9035-de7ee4258f97	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.097	2026-04-21 06:50:22.097	2	2026-04-21 06:50:22.096	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b54d17da-eb18-4b6f-b9fc-13d93af674fa	TW542221930371	建设 - 九龙街道北街延升段-凤山西路上段东侧北侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c76c87fe-dca7-4b7a-adaf-576554b44a39	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.194	2026-04-21 06:50:22.194	2	2026-04-21 06:50:22.193	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:180°，箱子方向:正面	
57689362-c6bd-4e59-845d-8734f9ea11f9	TW542221950372	建设 - 九龙街道东外街号岳中校左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	811af60e-1a13-44ea-b6b9-ebad6b1e3a28	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.196	2026-04-21 06:50:22.196	2	2026-04-21 06:50:22.195	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
1ae31f89-8652-4a8b-9fa0-dfa1481f7cf3	TW542221970373	建设 - 九龙街道东外街号岳中校右侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	fb837eb3-f162-4578-bcac-137f926b0b04	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.197	2026-04-21 06:50:22.197	2	2026-04-21 06:50:22.197	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
93ae17e7-1547-45b6-9d7c-7232126c7c1d	TW542221980374	建设 - 九龙街道北街幼儿园左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	cf225b09-d47a-49c8-b6c3-56d2c8f4ddac	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.199	2026-04-21 06:50:22.199	2	2026-04-21 06:50:22.198	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.5m，支臂2:2m，法兰角度:180°，箱子方向:正面	
5e8a746f-ecca-46cb-9ab6-8890108321cf	TW542222000375	建设 - 九龙街道北街延升段-凤山西路上段东侧南侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bdd316f6-74b0-49db-a552-239bc69d277b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.201	2026-04-21 06:50:22.201	2	2026-04-21 06:50:22.2	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.5m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
3ed4755d-ae4d-466e-b96e-9ce2893964e5	TW542222070379	建设 - 九龙街道中南街城关中学	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	15a49388-fd50-401d-a27e-0b583594443d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.207	2026-04-21 06:50:22.207	2	2026-04-21 06:50:22.207	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2m	
2ecc8341-0ff8-4aec-a4e8-c08ecf390d23	TW542221790363	建设 - 朝阳街道银城大道与花田路丁字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b569ae0b-da72-4be3-a08c-e99dee084102	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.18	2026-04-21 06:50:22.18	2	2026-04-21 06:50:22.179	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
cf10d1fa-1cf2-487d-b6f6-ab854407765b	TW542221840366	建设 - 九龙街道银城南路岳一中左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1275de94-77d3-4b9a-9740-03942c0a3279	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.185	2026-04-21 06:50:22.185	2	2026-04-21 06:50:22.184	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
2ea97b14-efb7-48b6-9096-9e7e9b1c5fbd	TW542221750361	建设 - 朝阳街道站前大道延升段球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	8f1e5890-0dac-472d-814b-7b0c5a99525f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.176	2026-04-21 06:50:22.176	2	2026-04-21 06:50:22.175	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
20e0a7e1-c78c-49dd-8c3f-d719e191bfce	TW542221700358	建设 - 一朝阳街道站前大道延升段球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b5eedf6e-5bdf-4f81-88fb-6402d5aeeb39	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.171	2026-04-21 06:50:22.171	2	2026-04-21 06:50:22.17	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
0c0345a2-99d0-4c78-afce-23e062e63683	TW542221730360	建设 - 朝阳街道站前大道延升段	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	826acabb-b4a1-4f11-8c75-05dce3e7d000	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.174	2026-04-21 06:50:22.174	2	2026-04-21 06:50:22.174	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
4f3d9f75-b692-4225-9b42-6c6f95f01f0b	TW542221860367	建设 - 九龙街道银城南路号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0a22c08e-ecac-4a54-bd9b-0f9535be5db4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.187	2026-04-21 06:50:22.187	2	2026-04-21 06:50:22.186	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
cceb8c45-a1ca-4ea4-8076-5e7284b45241	TW542221880368	建设 - 九龙街道凤山西路下段-银城南路北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7bc58894-f8eb-4397-8903-a5b65f6fd04f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.189	2026-04-21 06:50:22.189	2	2026-04-21 06:50:22.188	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
255be0e6-3e5f-4615-afac-84b3b7e4115e	TW542221900369	建设 - 九龙街道凤山西路下段北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6198d0ce-d598-47c0-9bc4-31227f08778b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.19	2026-04-21 06:50:22.19	2	2026-04-21 06:50:22.19	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ef0c56c5-96d1-48cb-ab8d-fd272b7860f9	TW542221910370	建设 - 九龙街道城西锦苑球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c76c52dd-af71-4ade-9814-011dff636c10	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.192	2026-04-21 06:50:22.192	2	2026-04-21 06:50:22.191	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
be293df1-98b1-4930-99a0-08d01f74dca6	TW542222020376	建设 - 九龙街道环城东路号南街小学	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0a29664b-5c95-42da-abd6-d894cc342d6c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.202	2026-04-21 06:50:22.202	2	2026-04-21 06:50:22.202	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
46f3f28a-6d67-42a4-ba58-2c17a1fe375c	TW542222030377	建设 - 九龙街道岳一中北门左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5c150818-241f-41ce-b9bd-0165bf51522c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.204	2026-04-21 06:50:22.204	2	2026-04-21 06:50:22.203	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
71c5fa38-d8b6-4297-bf88-1f7267318509	TW542222140383	建设 - 街道凤山西路中段-大西街北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	798d6ce7-9e82-429f-963c-fee0c5444935	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.215	2026-04-21 06:50:22.215	2	2026-04-21 06:50:22.214	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:2m，法兰角度:180°，箱子方向:正面	
98e6a4cf-a7c5-485e-912b-27754264dc24	TW542220980318	建设 - 九龙街道龙湖东一路-龙湖北二段北球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	2210d9fd-c44a-4656-b51f-7a06e282b2e3	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.099	2026-04-21 06:50:22.099	2	2026-04-21 06:50:22.098	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
72c65c37-3bf0-45f6-991a-2a3915ef4e4e	TW542221000319	建设 - 九龙街道龙湖北路二段-土门铺路西球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	213f7b5c-b94a-468d-85c9-b35810fcf434	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.101	2026-04-21 06:50:22.101	2	2026-04-21 06:50:22.1	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
d3ad3613-302d-4443-99c0-9b7a16f19941	TW542222210387	建设 - 朝阳街道龙凤路与银城中路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	15a30dd7-afac-42c3-a4a9-c60cb7c51f7c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.222	2026-04-21 06:50:22.222	2	2026-04-21 06:50:22.221	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3.5m，法兰角度:180°，箱子方向:正面	
1a210210-2a0d-4909-b641-760998f9f864	TW542222230388	建设 - 朝阳街道龙凤路与银城中路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ad043734-fd27-474e-95b2-3a5a70af1c15	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.224	2026-04-21 06:50:22.224	2	2026-04-21 06:50:22.223	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:4m，支臂2:1.8m，法兰角度:180°，箱子方向:正面	
40299745-a625-4f1b-aa74-6c38caf32d12	TW542222250389	建设 - 朝阳街道健康路移民学校右侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	35008331-2404-45d3-9d0b-a1111ccce553	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.226	2026-04-21 06:50:22.226	2	2026-04-21 06:50:22.225	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.5m，支臂2:3m，法兰角度:180°，箱子方向:正面	
c896f3f8-d43c-47a1-bbec-9427c6b0d0aa	TW542222270390	建设 - 朝阳街道健康路益民职业技术学校	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5dec5f07-ff94-4c19-a6e1-163cdce982c6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.227	2026-04-21 06:50:22.227	2	2026-04-21 06:50:22.227	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3m，法兰角度:180°，箱子方向:正面	
c85e3f79-b1ea-4972-a962-569d8c23d2df	TW542222170385	建设 - 朝阳街道银城大道公园三号13号门市	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	76e64f84-d0d5-49a0-ba64-a3f9526e02e2	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.218	2026-04-21 06:50:22.218	2	2026-04-21 06:50:22.218	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3.5m，法兰角度:180°，箱子方向:正面	
84820439-cf06-4c28-bfe0-3ff192ba8bc9	TW542222690414	建设 - 朝阳街道龙湖观澜西门口左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4be0817f-2ae8-4610-992d-a9857fa86138	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	2026-04-22 09:13:46.772	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.27	2026-04-22 09:13:46.773	2	2026-04-21 06:50:22.269	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ccf65d18-2d3e-4a3d-bfed-e3f0b89c7d64	TW542221020320	建设 - 九龙街道龙湖东一路-广岳大道南球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	72687970-7b2b-43d4-bd69-4b93f7fe99f2	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.102	2026-04-21 06:50:22.102	2	2026-04-21 06:50:22.102	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
9eb453a1-cea4-412a-8cdb-8520af812f67	TW542222630411	建设 - 九龙街道龙湖南路一段-站前大道东球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4f52df94-c93c-42f1-a3f5-a3e48ac4f477	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.264	2026-04-21 06:50:22.264	2	2026-04-21 06:50:22.264	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c55a071b-fca7-4d6e-960f-d05647761b33	TW542222650412	建设 - 岳池县九龙街道摩根时代大厦高位	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	2b1e817d-a8bb-4f61-b792-7983846a5363	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.266	2026-04-21 06:50:22.266	2	2026-04-21 06:50:22.265	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
8fa05fed-6cfc-48dc-aa93-73c7182ac4c0	TW542222670413	建设 - 朝阳街道龙湖观澜西门对面	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d3cc2380-aa03-4804-b068-4ccfea1adb0e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.268	2026-04-21 06:50:22.268	2	2026-04-21 06:50:22.267	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
116c9da4-bea2-44ea-9ea1-0c03bc3ed9d4	TW542216440067	建设 - 花园镇花园路东三段与花园路丁字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	39975705-d54b-484a-88b1-1d7d86551247	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.645	2026-04-21 06:50:21.645	3	2026-04-21 06:50:21.644	\N	\N	completed	2026-04-21 06:50:21.644	\N	\N	\N	\N	\N	\N	\N	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.8m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
f38fb328-c149-4fe9-adb8-345ecbd8ec89	TW542216520072	建设 - 花园镇花园路号东湖学校对面	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	15161e2c-501d-47de-84b8-2b55b0893148	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.653	2026-04-21 06:50:21.653	3	2026-04-21 06:50:21.653	\N	\N	completed	2026-04-21 06:50:21.653	\N	\N	\N	\N	\N	\N	利旧	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.8m，法兰角度:90°，箱子方向:正面	
0125f5b6-544c-46d2-823b-1379cc7ffc7c	TW542216470069	建设 - 花园镇花园路广安电力职业技术学校	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6cd8d659-afc0-4f86-b95d-891ebddf829e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.648	2026-04-21 06:50:21.648	3	2026-04-21 06:50:21.647	\N	\N	completed	2026-04-21 06:50:21.647	\N	\N	\N	\N	\N	\N	\N	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
f7a2029d-914d-4093-9a21-51444eed4704	TW542216540073	建设 - 花园镇花园路-花园路三段北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	110cf63c-464b-4e8e-aad7-a592a4677af1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.655	2026-04-21 06:50:21.655	3	2026-04-21 06:50:21.654	\N	\N	completed	2026-04-21 06:50:21.654	\N	\N	\N	\N	\N	\N	开表	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.6m，法兰角度:90°，箱子方向:正面	
28dd90fc-7a08-4d12-b20b-1179152b31be	TW542221030321	建设 - 九龙街道龙湖北路二段-龙湖大道东球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ecca3fef-966d-45a5-b027-8c14275341e9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.104	2026-04-21 06:50:22.104	2	2026-04-21 06:50:22.104	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
7ff17dcf-d503-406d-bb42-d3974534a06d	TW542216510071	建设 - 花园镇花园路东二路号东湖学校右侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	913add80-d4d1-484b-8a29-66a2b0afce54	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.652	2026-04-21 06:50:21.652	3	2026-04-21 06:50:21.651	\N	\N	completed	2026-04-21 06:50:21.651	\N	\N	\N	\N	\N	\N	\N	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.7m，法兰角度:90°，箱子方向:侧面	
4dd45f10-9b6c-445c-8b3e-2a4963a01c27	TW542216610077	建设 - 花园镇翔凤大道与花园路东三段西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	911e952c-a41d-435b-8f3f-ed90258e56b2	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.662	2026-04-21 06:50:21.662	3	2026-04-21 06:50:21.661	\N	\N	completed	2026-04-21 06:50:21.661	\N	\N	\N	\N	\N	\N	\N	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
95883175-d15f-4ebf-9ab0-7499c570cca5	TW542216560074	建设 - 花园镇花园路-花园路东三段北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	196e9814-c776-42cb-aeec-1956b5365239	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.657	2026-04-21 06:50:21.657	3	2026-04-21 06:50:21.656	\N	\N	completed	2026-04-21 06:50:21.656	\N	\N	\N	\N	\N	\N	开表	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.6m，法兰角度:90°，箱子方向:正面	
5bd2ef08-c5e6-4abf-819c-3bf3b8d17571	TW542219150217	建设 - 九龙街道站前大道贝恩幼儿园十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4b4b38d5-551f-455e-ae94-60d134cbab9c	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.915	2026-04-21 06:50:21.915	3	2026-04-21 06:50:21.915	\N	\N	completed	2026-04-21 06:50:21.915	\N	\N	\N	\N	\N	\N	红绿灯控制箱接线	completed	\N	\N	pending	\N	\N	\N	\N		
fa519f7b-b7ab-4066-a3fc-8eb19a1b7a8f	TW542217780142	建设 - 花园镇御景城幼儿园右侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	efa79643-4280-4129-8227-bc5abae248b1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.779	2026-04-21 06:50:21.779	3	2026-04-21 06:50:21.778	\N	\N	completed	2026-04-21 06:50:21.778	\N	\N	\N	\N	\N	\N	是	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:2m，法兰角度:90°，箱子方向:正面	
ca19eb04-351b-42d9-9695-96391f430998	TW542216630078	建设 - 花园镇翔凤大道与花园路东三段西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	87b88f06-5e10-4c3f-b5f8-9da604842a1f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.664	2026-04-21 06:50:21.664	3	2026-04-21 06:50:21.663	\N	\N	completed	2026-04-21 06:50:21.663	\N	\N	\N	\N	\N	\N	\N	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
ed1b15e9-30e2-42f4-82cb-c61d54d1e6fd	TW542217760141	建设 - 花园镇御景城幼儿园左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	77096170-b640-4c29-93dd-90c8b5db7878	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.777	2026-04-21 06:50:21.777	3	2026-04-21 06:50:21.776	\N	\N	completed	2026-04-21 06:50:21.776	\N	\N	\N	\N	\N	\N	\N	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:2m，法兰角度:90°，箱子方向:正面	
796fe989-9f90-4588-9faf-5a1b8c7293b9	TW542216420066	建设 - 花园镇翔凤大道辅道	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d3fc83cf-5e21-4396-a034-141115c126f0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.643	2026-04-21 06:50:21.643	3	2026-04-21 06:50:21.642	\N	\N	completed	2026-04-21 06:50:21.642	\N	\N	\N	\N	\N	\N	原天网	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.9m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
4c285aa7-58f5-41e9-b4f0-429814e3433c	TW542216460068	建设 - 花园镇花园路与花园路东三段丁字路口北侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c0d8afbd-40aa-4514-9e55-0f7bc1d07356	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.646	2026-04-21 06:50:21.646	3	2026-04-21 06:50:21.646	\N	\N	completed	2026-04-21 06:50:21.646	\N	\N	\N	\N	\N	\N	开表旁边电杆	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:1.5m，法兰角度:90°，箱子方向:正面	
760cfaac-dbcb-4f3b-be8b-c1b683565d37	TW542219130216	建设 - 九龙街道站前大道贝恩幼儿园十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	50195473-3223-4c80-a237-0d295030ff8f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.914	2026-04-21 06:50:21.914	3	2026-04-21 06:50:21.913	\N	\N	completed	2026-04-21 06:50:21.913	\N	\N	\N	\N	\N	\N	红绿灯控制箱接线	completed	\N	\N	pending	\N	\N	\N	\N		
fafd63a1-6028-484b-8322-5dcdc4671c88	TW542215800031	建设 - 九龙街道花田路与建设路十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a1062c60-5edb-461a-baa7-25e312abadd8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.581	2026-04-21 06:50:21.581	2	2026-04-21 06:50:21.58	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
ae7403a9-51bf-4f07-ba94-1a3ddc4f59ad	TW542215870035	建设 - 九龙街道建设路与花田路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	fe808ce4-2a83-45f4-9c17-d7164e17d7bb	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.588	2026-04-21 06:50:21.588	2	2026-04-21 06:50:21.587	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:3m，法兰角度:180°，箱子方向:正面	
f0b462ce-1a7a-4ab8-8b9c-b171f9d88882	TW542215990042	建设 - 九龙街道大西街东一段号前人行道	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7c3fa908-071f-4b58-8c3f-fa99e648b2e5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.6	2026-04-21 06:50:21.6	2	2026-04-21 06:50:21.599	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
afe8b9ee-a635-4621-b0c1-464461b15206	TW542216010043	建设 - 九龙街道成果路-广岳大道路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	cf6476ca-191f-4cfb-8e8b-407d70a1c8b0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.602	2026-04-21 06:50:21.602	2	2026-04-21 06:50:21.601	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
069c8e22-0a6d-40fe-8682-082b14902c9d	TW542216090047	建设 - 九龙街道银城东路与广岳大道十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4313969b-43b8-450c-a013-712cb6957f54	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.61	2026-04-21 06:50:21.61	2	2026-04-21 06:50:21.609	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2m，支臂2:4m，法兰角度:180°，箱子方向:正面	
029eed08-f129-4fa4-b03c-dd73b8b39459	TW542216490070	建设 - 花园镇花园路东二路号东湖学校左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	f654fe42-9724-495d-a651-5b48cc240cb6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.65	2026-04-21 06:50:21.65	3	2026-04-21 06:50:21.649	\N	\N	completed	2026-04-21 06:50:21.649	\N	\N	\N	\N	\N	\N	开表	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:2m，法兰角度:90°，箱子方向:正面	
a14ba8f4-c6c3-4761-b7a3-9c76e914c52e	TW542216370063	建设 - 九龙街道广岳大道与花田路十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6f5e2f93-9a73-4e7b-a6c4-c0c854e01900	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.637	2026-04-21 06:50:21.637	2	2026-04-21 06:50:21.637	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2m，法兰角度:180°，箱子方向:正面	
694f3718-683e-4d1a-bd95-f0f72de98d56	TW542219180219	建设 - 九龙街道站前大道贝恩幼儿园十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	75b14cc1-322c-432d-873d-5acf504306b6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.919	2026-04-21 06:50:21.919	3	2026-04-21 06:50:21.918	\N	\N	completed	2026-04-21 06:50:21.918	\N	\N	\N	\N	\N	\N	红绿灯控制箱接线	completed	\N	\N	pending	\N	\N	\N	\N		
5cf0a66a-38e1-46c6-a517-dfa3e7107689	TW542216680081	建设 - 花园镇花园路东二段17号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6e2b8ccd-15b0-4b56-950b-b5ebe5df8379	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.669	2026-04-21 06:50:21.669	3	2026-04-21 06:50:21.668	\N	\N	completed	2026-04-21 06:50:21.668	\N	\N	\N	\N	\N	\N	\N	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.8m，支臂2:1.2m，法兰角度:180°，箱子方向:侧面	
71d7a33e-d2e0-4372-bfc1-e3c1508401a7	TW542216790087	建设 - 九龙街道安拱路与成果路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	2cd9d52f-c82c-47ef-99fe-8d87e8873a63	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.68	2026-04-21 06:50:21.68	2	2026-04-21 06:50:21.679	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
3ca109db-1457-420b-a45a-7dbb7a893d55	TW542216870091	建设 - 九龙街道花田路与安拱路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5917e1c2-18f6-40bd-9644-08f1e5e831b9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.688	2026-04-21 06:50:21.688	2	2026-04-21 06:50:21.687	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
ef0bab31-b99e-47c9-8f11-2f8fab6c218d	TW542216990098	建设 - 九龙街道安拱路与花田路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4beec8e6-733f-4b24-a476-868b411ba646	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.7	2026-04-21 06:50:21.7	2	2026-04-21 06:50:21.699	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.2m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
747320a2-9fbd-40fd-ae9a-d50f507b1b09	TW542217090104	建设 - 九龙街道翔凤大道与东湖路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d73a21e5-4cdc-48f3-bb23-6daab23715f4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.71	2026-04-21 06:50:21.71	2	2026-04-21 06:50:21.71	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:2m，法兰角度:180°，箱子方向:正面	
3732d498-0965-4c8f-970d-d27f76090f27	TW542217200109	建设 - 九龙街道安拱路与翔凤大道十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	25557c11-e2a3-483f-9030-3f8fc409e4b6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.721	2026-04-21 06:50:21.721	2	2026-04-21 06:50:21.72	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:4m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
c664e147-3007-4fd2-bb75-7d838455eb67	TW542219620244	建设 - 花园镇花园路号岳池县残疾人康复中心	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	cd6db5aa-6191-4890-b5b3-2444fcda6944	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.963	2026-04-21 06:50:21.963	3	2026-04-21 06:50:21.962	\N	\N	completed	2026-04-21 06:50:21.962	\N	\N	\N	\N	\N	\N	一期天网	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:1.5m，法兰角度:90°，箱子方向:正面	
9c9f7797-c5f3-4d11-b278-391f76e88e2c	TW542219160218	建设 - 九龙街道站前大道贝恩幼儿园十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	68ee00b1-17c8-438b-8220-07d231ffd223	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.917	2026-04-21 06:50:21.917	3	2026-04-21 06:50:21.916	\N	\N	completed	2026-04-21 06:50:21.916	\N	\N	\N	\N	\N	\N	红绿灯控制箱接线	completed	\N	\N	pending	\N	\N	\N	\N		
a6f7fc59-746f-4211-b83f-928b289f2796	TW542219580242	建设 - 花园镇花园路东二段号东湖幼儿园左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	52254165-f8be-4699-8867-90028c41789b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.959	2026-04-21 06:50:21.959	3	2026-04-21 06:50:21.958	\N	\N	completed	2026-04-21 06:50:21.958	\N	\N	\N	\N	\N	\N	利旧	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.7m，支臂2:1.2m，法兰角度:180°，箱子方向:正面	
9e1efcd7-9669-4583-93e9-2609d988f7e8	TW542217210110	建设 - 九龙街道安拱路与翔凤大道十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d188c8bc-42db-47a1-a0f7-69a5bad624b3	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.722	2026-04-21 06:50:21.722	2	2026-04-21 06:50:21.722	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.8m，支臂2:2m，法兰角度:180°，箱子方向:正面	
e88cb111-e446-4faf-8700-1db2d6dba4c3	TW542217340117	建设 - 九龙街道成果路与建设路十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	fda89685-610c-4886-8a6c-c9d8c9cfe1d5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.734	2026-04-21 06:50:21.734	2	2026-04-21 06:50:21.734	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2m，法兰角度:180°，箱子方向:正面	
e3df4230-4af3-4d8b-9d9a-7418e3969956	TW542217440123	建设 - 九龙街道建设路与花田路十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	34caf235-a78e-42e4-b412-d28d5ff784f1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.745	2026-04-21 06:50:21.745	2	2026-04-21 06:50:21.744	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
9957a42a-f42d-4eea-8013-ceff66f6e96f	TW542217880147	建设 - 九龙街道银城东路号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	8bc7f4cf-bb01-48d8-8d9a-0acf64f0cd1d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.788	2026-04-21 06:50:21.788	2	2026-04-21 06:50:21.788	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.8m，支臂2:2.5m，法兰角度:180°，箱子方向:正面	
1a133b15-f5e8-4144-97e7-a377c5f05a11	TW542219110215	建设 - 九龙街道站前大道贝恩幼儿园十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9aef3cb4-00cf-4c78-8e80-32d8ade6576d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.912	2026-04-21 06:50:21.912	4	2026-04-21 06:50:21.911	\N	\N	completed	2026-04-21 06:50:21.911	\N	\N	\N	\N	\N	\N	在旁边天网接线	completed	2026-04-21 06:50:21.911	\N	completed	\N	\N	\N	pending		
01dffc25-e0d2-4c06-b848-0562bee783ac	TW542219880259	建设 - 九龙街道花园路假日绿洲对面	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ad9fffdc-e9a0-421d-b543-31056a5f86c0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.989	2026-04-21 06:50:21.989	2	2026-04-21 06:50:21.988	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.9m，支臂2:1.7m，法兰角度:180°，箱子方向:正面	
f3657f48-2997-49da-84f2-f08890dbcf0e	TW542218450178	建设 - 朝阳街道龙凤路与成果路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7b01b698-6343-472d-b911-7b69eae6fc1e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.845	2026-04-21 06:50:21.845	2	2026-04-21 06:50:21.845	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.8m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
30613182-83d1-4b02-95ad-455e20573c38	TW542220050268	建设 - 九龙街道师范街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	579e2e64-84c4-4e68-a0fa-a8d595b118e7	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.006	2026-04-21 06:50:22.006	2	2026-04-21 06:50:22.005	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
9b81a25d-842c-4042-8b54-bf59ed398580	TW542218020155	建设 - 朝阳街道成果路与龙凤路十字路口南侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	49b5f987-f82b-432b-8256-a0edb0529337	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.803	2026-04-21 06:50:21.803	2	2026-04-21 06:50:21.802	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.4m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
cd5cabbc-9c8e-4c4a-b8f7-c2c58844e70d	TW542220080270	建设 - 九龙街道花园路号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	2993bab9-962f-486a-9bf3-2c094747fb82	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.009	2026-04-21 06:50:22.009	2	2026-04-21 06:50:22.008	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.9m，支臂2:0.7m，法兰角度:180°，箱子方向:正面	
62933529-cfdc-47c7-b4c1-b0cffa6609cd	TW542218340172	建设 - 九龙街道站前大道贝恩幼儿园十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1e845049-8686-42ff-9ee3-e95430682a09	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.835	2026-04-21 06:50:21.835	4	2026-04-21 06:50:21.834	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	2026-04-21 17:56:33.047	\N	completed	\N	\N	\N	pending		
7b36266e-c060-4403-8deb-a072e5ce6667	TW542218480180	建设 - 朝阳街道成果路幼儿园南侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5f7a15ae-bb3e-48ed-b9ef-660914efbaaf	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.849	2026-04-21 06:50:21.849	2	2026-04-21 06:50:21.848	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3.2m，法兰角度:180°，箱子方向:正面	
453e3da4-1a22-459e-b53d-692e281e4b23	TW542219420233	建设 - 九龙街道翔凤大道与滨河东路十字路口南侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4ee4f72d-7f33-4511-81f6-498af7215543	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.943	2026-04-21 06:50:21.943	2	2026-04-21 06:50:21.943	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:180°，箱子方向:正面	
51ed0ccf-a5a1-4700-8453-53af96611830	TW542220280281	建设 - 朝阳街道银城中路与银城大道十字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4ce06f85-4b44-4845-b765-81cba04732e4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.029	2026-04-21 06:50:22.029	2	2026-04-21 06:50:22.028	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.5m，法兰角度:180°，箱子方向:正面	
7a047b49-3874-4fd9-9bff-b564aefa4d2b	TW542220410288	建设 - 朝阳街道银城中路与龙凤路十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	250b4895-8a58-4865-8eef-0f5917eca477	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.042	2026-04-21 06:50:22.042	2	2026-04-21 06:50:22.041	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:4m，支臂2:1.8m，法兰角度:180°，箱子方向:正面	
35ad7c57-7ac3-4a94-bb8f-915d46a98938	TW542220440290	建设 - 朝阳街道龙凤路与银城中路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	f92a9d9c-c32c-4fdc-a03e-d81560438c22	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.045	2026-04-21 06:50:22.045	2	2026-04-21 06:50:22.045	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:3.5m，支臂2:1.7m，法兰角度:180°，箱子方向:正面	
9be89613-4f03-4ee6-848b-245850c54ebf	TW542219600243	建设 - 花园镇花园路东二段号东湖幼儿园右侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6b3da651-de47-4bd9-a9d9-dcf22c3d1cb0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.961	2026-04-21 06:50:21.961	3	2026-04-21 06:50:21.96	\N	\N	completed	2026-04-21 06:50:21.96	\N	\N	\N	\N	\N	\N	利旧	completed	\N	\N	pending	\N	\N	\N	\N	支臂1:0.5m，支臂2:1m，法兰角度:180°，箱子方向:正面	
69a44d4e-831b-40d1-88a1-825cf4034f71	TW542221210331	建设 - 朝阳街道龙凤路与花田路十字路口西侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	910e0943-120c-48f3-8c77-cacb8a686887	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.122	2026-04-21 06:50:22.122	2	2026-04-21 06:50:22.121	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，支臂2:8m，法兰角度:180°，箱子方向:正面	
10fe669e-008d-4264-ad32-68ed210f5530	TW542221720359	建设 - 朝阳街道站前大道延升段球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	181e363c-5bfe-4405-9b6e-0270f5e3e8e4	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.172	2026-04-21 06:50:22.172	2	2026-04-21 06:50:22.172	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
7f0b8f4a-149b-4c7b-88bf-0975b4ebeae1	TW542221510348	建设 - 朝阳街道站前大道延升段球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e64e2e44-9c6d-46c7-aebc-794aa06689be	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.152	2026-04-21 06:50:22.152	2	2026-04-21 06:50:22.151	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
99d1818f-ed76-4c1b-bbf3-d8e5c487ae81	TW542222050378	建设 - 九龙街道大西街号岳池县师范附属小学	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	252f3ff9-c648-4556-a4d5-74fea8c997f7	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.206	2026-04-21 06:50:22.206	2	2026-04-21 06:50:22.205	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:2.5m，法兰角度:90°，箱子方向:正面	
57155173-5180-4781-83aa-95ebf7ab1d23	TW542222100381	建设 - 九龙街道凤山西路中段球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9f96489b-c668-4099-a258-7523c2a77280	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.211	2026-04-21 06:50:22.211	2	2026-04-21 06:50:22.21	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:4m，法兰角度:90°，箱子方向:正面	
b72f2ffa-8424-4b9c-9dcc-1af9d011d209	TW542222620410	建设 - 九龙街道龙湖南路一段-龙湖西路西球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b2e891a8-c816-4a5f-b540-d791c4936acb	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.263	2026-04-21 06:50:22.263	2	2026-04-21 06:50:22.262	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c0db7789-7840-4dd1-85b9-26c598e1bf5a	TW542220520294	建设 - 朝阳街道翔凤大道与翔凤大道十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	412cde8d-2e4e-4d8d-a790-4a52f7dcfaae	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.053	2026-04-21 06:50:22.053	2	2026-04-21 06:50:22.052	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.5m，支臂2:2m，法兰角度:180°，箱子方向:正面	
ebe20772-2822-4ad1-bf3a-5742effa1550	TW542221230332	建设 - 朝阳街道龙凤路与花田路十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	54bc40f9-100f-4db9-b0ae-9b814da77bb7	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.124	2026-04-21 06:50:22.124	2	2026-04-21 06:50:22.123	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，支臂2:2.2m，法兰角度:180°，箱子方向:正面	
272fb464-fb41-4707-a310-29c2adeb8305	TW542221490347	建设 - 朝阳街道站前大道与银城大道十字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e9133158-f33a-4e6d-8e11-7e6fe59a040f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.15	2026-04-21 06:50:22.15	2	2026-04-21 06:50:22.149	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.5m，支臂2:0.6m，法兰角度:180°，箱子方向:正面	
3e9ec611-87b4-4da3-af91-c27f9d8a5955	TW542221770362	建设 - 朝阳街道银城大道与花田路丁字路口西侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	097bdfb7-2e48-4c43-8538-05b7c96c8cd8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.178	2026-04-21 06:50:22.178	2	2026-04-21 06:50:22.177	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，支臂2:1.5m，法兰角度:180°，箱子方向:正面	
e4824258-c9df-49a8-bf10-557647ee5ae4	TW542221800364	建设 - 朝阳街道花田路与银城大道丁字路口北侧以西	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	8b47f94c-c570-4721-ab9a-5bff08e62a26	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.181	2026-04-21 06:50:22.181	2	2026-04-21 06:50:22.181	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:1.8m，支臂2:1m，法兰角度:180°，箱子方向:正面	
7894e073-4c32-41c9-bb52-d7f8597e4f72	TW542222160384	建设 - 朝阳街道银城大道与银城中路十字路口东侧以南	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	36224daf-a14e-42db-acb2-fb8bcd443873	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.216	2026-04-21 06:50:22.216	2	2026-04-21 06:50:22.216	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，支臂2:0.3m，支臂3:0.3m，法兰角度:180°，箱子方向:正面	
4397643b-01aa-4063-959f-7e7b25f644f7	TW542222190386	建设 - 朝阳街道银城大道与银城中路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	080364e4-7da5-43e8-8bf5-0238e4f4a890	6ad02c6f-5853-44e6-af45-898bfbdfcea1	aa62bac0-30e3-4e06-9881-340248455f4d	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.22	2026-04-21 06:50:22.22	2	2026-04-21 06:50:22.219	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.6m，支臂2:1m，法兰角度:180°，箱子方向:正面	
c7c5d293-52ba-4d77-912d-4f3bac400a75	TW542217530128	建设 - 顾县镇G金城北街号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	be180a41-781c-4c0a-a198-f2990975af49	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.754	2026-04-21 06:50:21.754	2	2026-04-21 06:50:21.753	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
3101164c-bee3-40b2-8eee-4bf3654ff3dd	TW542216120049	建设 - 九龙街道广岳大道与银城东路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7453da5b-abcf-44c8-806b-cc30c903e793	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.613	2026-04-21 06:50:21.613	2	2026-04-21 06:50:21.612	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
aebe90c6-c6ff-440e-bc37-cb3fc4ffe6e8	TW542216140050	建设 - 九龙街道广岳大道与银城东路十字路口东侧以北	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	1ffccfab-c013-4fd5-a687-da5c73ddf7d9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.615	2026-04-21 06:50:21.615	2	2026-04-21 06:50:21.614	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N	支臂1:0.7m, 支臂2:2m, 法兰角度:180度, 箱子方向:正面	
0046c80c-9b3f-4a57-8e9c-056469edddd9	TW542217550129	建设 - 顾县镇中华街号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b8e55b4f-ffb9-4f41-a72e-82ac22644015	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.756	2026-04-21 06:50:21.756	2	2026-04-21 06:50:21.755	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
e1766bb5-af43-48b2-bfe0-2b9e7c13b8c8	TW542217570130	建设 - 顾县镇团结街号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	320915b4-2f54-4a0e-9d82-6f2146c67847	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.757	2026-04-21 06:50:21.757	2	2026-04-21 06:50:21.757	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
6fb3187c-fd40-4bb5-895b-1538658fa8d1	TW542217580131	建设 - 顾县镇长兴路号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	4d4e7b20-466d-4036-812d-43048f851b86	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.759	2026-04-21 06:50:21.759	2	2026-04-21 06:50:21.758	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
84bb0e8d-7036-4985-a098-895e7405d8df	TW542217620133	建设 - 顾县平安路号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	8911623e-8193-4092-aebc-0e74b354ebb1	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.763	2026-04-21 06:50:21.763	2	2026-04-21 06:50:21.762	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
fae1fec7-6b46-456a-929d-712b583c955e	TW542217640134	建设 - 顾县镇顾兴街号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ba734f85-57a2-4a9f-a110-fe83bba4190a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.765	2026-04-21 06:50:21.765	2	2026-04-21 06:50:21.764	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
cd3e9cb9-c451-47c8-b373-d681067258a9	TW542217660135	建设 - 苟角镇古井街号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	24a74a8e-9770-45b5-9d2e-1f6d46a867d0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.766	2026-04-21 06:50:21.766	2	2026-04-21 06:50:21.766	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
762bcc68-436f-4112-88db-7901e9d94df9	TW542218000154	建设 - 九龙街道银城东路与建设路十字路口北侧以东	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a050cd27-dbf5-451a-a6e2-dcb23cfb9ef9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:21.801	2026-04-21 06:50:21.801	2	2026-04-21 06:50:21.8	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
d27451e0-15cf-4c25-8e25-fb3b97392631	TW542219990265	建设 - 九龙街道九龙堰巷号岳中校中门	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5622de84-5bec-4bcd-9949-b0e3c30a91bd	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22	2026-04-21 06:50:22	2	2026-04-21 06:50:21.999	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
f0da1380-b2b2-4d6d-b4bf-61dafb6cfbd7	TW542220770307	建设 - 九龙街道龙湖公园东球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ce71e884-c0e1-4900-96fc-ffefcd4d88e3	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.078	2026-04-21 06:50:22.078	2	2026-04-21 06:50:22.077	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
cb7a34cc-aa4e-4117-8ea4-61ffcc548fc1	TW542220790308	建设 - 九龙街道龙湖东一路-龙湖路南二段北球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	df429f3d-2751-49c9-bbe5-7ff51c07a20d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.08	2026-04-21 06:50:22.08	2	2026-04-21 06:50:22.079	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
6bc86d0f-39a6-431e-8d4c-7b143c7f7b73	TW542221050322	建设 - 朝阳街道龙湖大道-龙湖南路一段北球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b842cc27-68ee-4793-9633-5edcb11aa263	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.106	2026-04-21 06:50:22.106	2	2026-04-21 06:50:22.105	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
602a9e48-0fd9-4617-bcdf-8348f03d62ab	TW542221070323	建设 - 朝阳街道龙湖南路一段-龙湖大道东球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	20d5489a-c652-4000-af4d-869ca9294fc7	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.108	2026-04-21 06:50:22.108	2	2026-04-21 06:50:22.107	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b7909ec8-91fa-4ce5-ae44-63d604794137	TW542221090324	建设 - 朝阳街道龙湖公园廓桥球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	37d6a72e-90f6-445b-bacf-08225a4cb4b5	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.109	2026-04-21 06:50:22.109	2	2026-04-21 06:50:22.109	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
1c5824a9-96be-44c8-ac59-a9bf4f91616a	TW542221100325	建设 - 九龙街道龙湖公园西球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	3c0b3e59-eff6-4526-990f-f8ddc7feb415	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.111	2026-04-21 06:50:22.111	2	2026-04-21 06:50:22.11	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a1672d7c-ca46-44c9-aab2-eaf4c1aa306e	TW542221120326	建设 - 九龙街道龙湖公园北球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6883ed1e-ae38-4cfd-8d1c-4a3c8e5ef31d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.113	2026-04-21 06:50:22.113	2	2026-04-21 06:50:22.112	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
5f55e300-686a-4207-9a01-97e139040629	TW542221140327	建设 - 朝阳街道龙湖南路二段中间球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	0484e603-a994-470b-b4aa-f4b4de50b25d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.115	2026-04-21 06:50:22.115	2	2026-04-21 06:50:22.114	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
11c863e8-724e-4f90-a81a-265645eb138b	TW542221160328	建设 - 朝阳街道龙湖大道-龙湖南路二段南球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	6afb1bf5-0d37-427f-a797-60a785bd0aa8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.116	2026-04-21 06:50:22.116	2	2026-04-21 06:50:22.116	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
cf117cf7-7ae0-4b41-a972-622164231da1	TW542222080380	建设 - 九龙街道凤鸣街号岳池县幼儿园	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	60b25275-9352-404b-b120-ae214de217cb	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.209	2026-04-21 06:50:22.209	2	2026-04-21 06:50:22.208	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
094d30eb-1e23-4117-b63c-2d4627347d03	TW542222280391	建设 - 白庙镇白杨路号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	400eddbc-11a6-48fd-bade-9324a57f1168	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.229	2026-04-21 06:50:22.229	2	2026-04-21 06:50:22.228	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
edc23872-e431-4577-bde2-31d4ea6d3b45	TW542222300392	建设 - 白庙镇白玉街号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9ddd3ce2-791b-466e-a6e7-5584fd888a39	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.231	2026-04-21 06:50:22.231	2	2026-04-21 06:50:22.23	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
cac6f372-032f-497f-9bc5-077effc9a851	TW542222320393	建设 - 白庙镇白玉路号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	8e5e677a-0c16-4a6e-83a4-5b796fa97724	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.233	2026-04-21 06:50:22.233	2	2026-04-21 06:50:22.232	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
3097da0c-0912-49a4-a0ed-7430ae806b1c	TW542222340394	建设 - 白庙镇便民服务中心旁球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5c352a7d-56b2-4a64-b207-aa42694a1d55	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.234	2026-04-21 06:50:22.234	2	2026-04-21 06:50:22.234	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
3b495eaf-e623-466a-88b6-945654630590	TW542222350395	建设 - 石垭镇中学右侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	5a09d6d5-a622-4544-95b7-8cc6a970cfac	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.236	2026-04-21 06:50:22.236	2	2026-04-21 06:50:22.235	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
0f02a6d1-8fdc-4cac-a80e-6dacc73022df	TW542222370396	建设 - 石垭镇中学左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9ac2d72a-59b6-4f35-a3f4-952c0907e9ee	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.238	2026-04-21 06:50:22.238	2	2026-04-21 06:50:22.237	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
636a6027-c54f-445d-bbe5-60df72258636	TW542222390397	建设 - 石垭镇岳池至石垭	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	b9e2c903-f551-4443-aafb-6ee05002a2f6	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.24	2026-04-21 06:50:22.24	2	2026-04-21 06:50:22.239	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ea8734d6-b8ab-431a-906b-1d76a1103d4f	TW542222410398	建设 - 坪滩镇坪滩小学河边	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	3b980501-39b7-4e4b-bc5f-12a227d106f7	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.241	2026-04-21 06:50:22.241	2	2026-04-21 06:50:22.241	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
e1a6ee94-0c03-49d4-bb0b-67f6f3977ff7	TW542222420399	建设 - 石垭镇石垭至岳池	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7e734cad-3dcd-496e-9a90-71d8f5da9873	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.243	2026-04-21 06:50:22.243	2	2026-04-21 06:50:22.242	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
2a143119-f368-47a6-b5d0-e661b8fc1c84	TW542222440400	建设 - 石垭镇红庙玉屏山村号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	f9cf8add-981c-46b1-9381-4c6f470a1c91	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.245	2026-04-21 06:50:22.245	2	2026-04-21 06:50:22.244	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
cab55e1c-4d20-429a-aaac-4ea085fe80ff	TW542222460401	建设 - 石垭镇红庙玉屏山村组号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	99b3fa54-7620-48f5-8e44-24627c42f7bc	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.247	2026-04-21 06:50:22.247	2	2026-04-21 06:50:22.246	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
179ffa9a-5ffb-4526-bb74-034fe0d09ab1	TW542222480402	建设 - 岳池县坪滩镇马家沟村组	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9720fe0c-a91b-41f6-940d-4b119e088f4b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.249	2026-04-21 06:50:22.249	2	2026-04-21 06:50:22.248	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
e23b8b9f-76e4-47bb-ab5f-900be0bcc2de	TW542222500403	建设 - 岳池县坪滩镇学堂街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	fb5d6ec7-3fa3-41b5-aea4-c762c3ddf96b	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.251	2026-04-21 06:50:22.251	2	2026-04-21 06:50:22.25	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
57fb6060-54f2-4d10-9a5d-11dc79e2421c	TW542222520404	建设 - 岳池县坪滩镇学堂街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e95237ac-6951-4be6-bcb8-8c2f79230814	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.252	2026-04-21 06:50:22.252	2	2026-04-21 06:50:22.252	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
eaa28fed-3fde-46f8-820e-09ac727de2fb	TW542222530405	建设 - 坪滩镇广场东街号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9a047f9d-d2ae-43d8-9802-1c93abcd9e73	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.254	2026-04-21 06:50:22.254	2	2026-04-21 06:50:22.253	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a4fb21bd-8b62-40ca-b14f-3e861ea6bfbb	TW542222550406	建设 - 岳池县坪滩镇广场街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9b332741-0a7e-462a-831f-69381ebe726f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.256	2026-04-21 06:50:22.256	2	2026-04-21 06:50:22.255	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b57046f1-e5f7-4d79-ac5d-f0b4ad586cdc	TW542222570407	建设 - 岳池县坪滩镇越江路客运站	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d360d95f-144d-4f5c-90f5-9ca1e9888f07	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.257	2026-04-21 06:50:22.257	2	2026-04-21 06:50:22.257	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
89e8b611-c437-4368-bcc3-96b8fe15d652	TW542222580408	建设 - 岳池县坪滩镇财富广场	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	e94a96e7-0eae-4b41-9c96-e4d372294cf9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.259	2026-04-21 06:50:22.259	2	2026-04-21 06:50:22.258	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
936db1bd-58b8-42f3-a5c5-be19f20f6757	TW542222600409	建设 - 九龙街道龙湖南路一段-龙湖大道西球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	70ebac56-09d5-48c1-b646-859fd12738a8	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.261	2026-04-21 06:50:22.261	2	2026-04-21 06:50:22.26	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
1be8bf34-2b4f-466c-adec-33629d2432a0	TW542222710415	建设 - 石垭镇新马路下字路口	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	14bb53a4-73c9-4b9b-9094-4eaeb3da89d0	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.272	2026-04-21 06:50:22.272	2	2026-04-21 06:50:22.271	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
284385a7-d66b-41ae-b4fc-00b988d397a2	TW542222730416	建设 - 石垭镇兴华街中段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	9836fa98-30e5-4c9a-9550-1e59b92e850a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.273	2026-04-21 06:50:22.273	2	2026-04-21 06:50:22.273	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
5adcbe91-5c17-46e2-bdbe-6e3f6017b169	TW542222740417	建设 - 石垭镇车站街号球机	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	744d1904-26f3-4a9c-be20-bdd522c3e383	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.275	2026-04-21 06:50:22.275	2	2026-04-21 06:50:22.274	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
b2ace3b9-24b2-4ef6-93c6-0cdad369a273	TW542222760418	建设 - 岳池县石垭镇正街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	bee693e6-e129-4417-9436-e4d619d9caed	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.277	2026-04-21 06:50:22.277	2	2026-04-21 06:50:22.276	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
a5330108-d16c-40a5-a95c-0930576aba4d	TW542222780419	建设 - 石垭镇正街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	fc9e4fc2-1e92-40a9-a989-6e44bfc40d0f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.279	2026-04-21 06:50:22.279	2	2026-04-21 06:50:22.278	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
dd8aed2e-ccf1-4657-8cd4-d3b01ef65bee	TW542222800420	建设 - 石垭镇东方文化武术学校	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	d57a2417-5dd0-434e-a889-5db4c89bde0d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.282	2026-04-21 06:50:22.282	2	2026-04-21 06:50:22.28	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
4587e2db-154a-46fd-90cd-302234dfeaf7	TW542222840421	建设 - 石垭镇马路街东段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	882a97a8-0905-4360-96cc-151207bf60e9	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.287	2026-04-21 06:50:22.287	2	2026-04-21 06:50:22.284	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
05d475f6-82d8-4894-bf5b-f65ce657d6c4	TW542222900422	建设 - 石垭镇乡义巷号壁杆	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c0705410-a543-45c8-9e1a-11e68fb4611d	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.291	2026-04-21 06:50:22.291	2	2026-04-21 06:50:22.29	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ec7780cc-f087-4fb0-ae67-6f5af4ddcba9	TW542222930423	建设 - 石垭镇马路街东段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	a4eb3732-cf39-4ca6-b59d-59f5348bd592	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.294	2026-04-21 06:50:22.294	2	2026-04-21 06:50:22.293	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c1aa0878-f669-43b2-b375-b3b4d638a731	TW542222950424	建设 - 石垭镇马路街南段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	384e0c57-c3e7-4a61-8e3b-cf44f5eeae9e	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.296	2026-04-21 06:50:22.296	2	2026-04-21 06:50:22.295	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
64b7572f-51a4-4e03-b187-2ef0d65256ce	TW542222970425	建设 - 石垭镇马路街东段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	42408577-78bb-414b-9720-7e9dc8c15cd3	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.298	2026-04-21 06:50:22.298	2	2026-04-21 06:50:22.297	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
183cd668-ed3c-4ebd-a0e9-b2b19301ef7d	TW542223000426	建设 - 石垭镇下街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	c8516b3a-b5e1-46bc-88b7-c020a4e56fce	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.301	2026-04-21 06:50:22.301	2	2026-04-21 06:50:22.3	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
ef7cab68-39e8-4f8b-8a5b-95aa2ab41dd9	TW542223020427	建设 - 石垭镇希望街石垭小学左侧	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	ad37cc15-f5e1-4615-8a99-f9959107eb9a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.303	2026-04-21 06:50:22.303	2	2026-04-21 06:50:22.302	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
4e4ad585-c4dd-4e7a-bdc7-7bd6af0efae4	TW542223040428	建设 - 石垭镇兴华街下段号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	58649004-5e31-4019-8bdd-2a261c9b5e62	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.305	2026-04-21 06:50:22.305	2	2026-04-21 06:50:22.304	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
cd8e6d3f-239e-4e03-b9f7-26a5d3166ac5	TW542223070429	建设 - 石垭镇兴华街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	7e51be5d-df20-44e7-b746-728bc7ee788f	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.308	2026-04-21 06:50:22.308	2	2026-04-21 06:50:22.307	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
c3fa0a45-e445-43f2-9c1c-a2ef5fd27fd3	TW542223090430	建设 - 石垭镇石垭至罗渡方向	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	8ff01894-dea5-412a-ae73-b806ef39ce31	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.31	2026-04-21 06:50:22.31	2	2026-04-21 06:50:22.309	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
cc796322-1f10-4ce1-beda-64cd8a820e7a	TW542223110431	建设 - 石垭镇石普大街号	岳池县2025天网新建	NEW_BUILD	NORMAL	ASSIGNED	32bd9365-d5cf-49a0-8de2-af927130141a	6ad02c6f-5853-44e6-af45-898bfbdfcea1	434bdcdb-d1f4-4512-9203-00d42177a9d0	\N	\N	\N	\N	\N	\N	\N	\N	2026-04-21 06:50:22.312	2026-04-21 06:50:22.312	2	2026-04-21 06:50:22.312	\N	\N	completed	\N	\N	\N	\N	\N	\N	\N	\N	pending	\N	\N	\N	\N	\N	\N	\N		
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: tianwang
--

COPY public.users (id, username, password, real_name, phone, avatar, role, department, is_active, wx_open_id, created_at, updated_at) FROM stdin;
6ad02c6f-5853-44e6-af45-898bfbdfcea1	admin	$2a$10$lKNCE/e4IqEZjvEOgI7MoOGTnpeRELwTUyJcXu2f2NjGLLRyuM5.m	系统管理员	13800000000	\N	ADMIN	信息中心	t	\N	2026-04-17 13:43:10.657	2026-04-19 03:22:07.852
229716e1-a6a2-49a1-aa75-3facd918571d	liuyang	$2a$10$tUpal8XXPp/V4s2ppkKTEedTguqQ2OO2bvWF6KP6bM4Ji54220JEe	刘阳	\N	\N	TECHNICIAN	\N	t	\N	2026-04-19 04:39:39.807	2026-04-19 04:39:39.807
6dc9956f-9190-473f-8f81-c99737a82799	zhangjun	$2a$10$328P1o9m0mTul2KPN45Gz.MaoXFEwLgnFS8ZLJo.rt1WMvtlzkZOS	张军	\N	\N	ADMIN	管理部	t	\N	2026-04-19 09:54:57.315	2026-04-19 09:54:57.315
f7a717e6-1c23-410f-b01a-73e96f01c9d4	liulei	$2a$10$ZfmCCUtNPLfo4s6ZnQu2cus.BuUa5nsXl/TMKlR.ct1JiCfx1IBLe	刘磊	\N	\N	TECHNICIAN	\N	t	\N	2026-04-20 22:01:52.204	2026-04-20 22:01:52.204
434bdcdb-d1f4-4512-9203-00d42177a9d0	linpeng	$2a$10$0LcybCJE22y0kH5cgxPPZe.5Bg7k41MHOYKlA28712cVBfekTGEG.	林鹏	\N	\N	TECHNICIAN	\N	t	\N	2026-04-21 06:39:14.988	2026-04-21 06:39:14.988
aa62bac0-30e3-4e06-9881-340248455f4d	fuhao	$2a$10$dF4ufSkk3DL2IB8k6F/uuuTReD05XouW7rAebqsg3DAzatPlKwRoK	符浩	\N	\N	TECHNICIAN	\N	t	\N	2026-04-21 06:39:15.079	2026-04-21 06:39:15.079
\.


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: device_categories device_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.device_categories
    ADD CONSTRAINT device_categories_pkey PRIMARY KEY (id);


--
-- Name: devices devices_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_pkey PRIMARY KEY (id);


--
-- Name: inventory_items inventory_items_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_items
    ADD CONSTRAINT inventory_items_pkey PRIMARY KEY (id);


--
-- Name: inventory_transactions inventory_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_transactions
    ADD CONSTRAINT inventory_transactions_pkey PRIMARY KEY (id);


--
-- Name: inventory_transfers inventory_transfers_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_transfers
    ADD CONSTRAINT inventory_transfers_pkey PRIMARY KEY (id);


--
-- Name: operation_logs operation_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.operation_logs
    ADD CONSTRAINT operation_logs_pkey PRIMARY KEY (id);


--
-- Name: requisition_items requisition_items_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.requisition_items
    ADD CONSTRAINT requisition_items_pkey PRIMARY KEY (id);


--
-- Name: requisitions requisitions_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.requisitions
    ADD CONSTRAINT requisitions_pkey PRIMARY KEY (id);


--
-- Name: system_configs system_configs_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.system_configs
    ADD CONSTRAINT system_configs_pkey PRIMARY KEY (id);


--
-- Name: technician_inventory technician_inventory_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.technician_inventory
    ADD CONSTRAINT technician_inventory_pkey PRIMARY KEY (id);


--
-- Name: ticket_attachments ticket_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.ticket_attachments
    ADD CONSTRAINT ticket_attachments_pkey PRIMARY KEY (id);


--
-- Name: ticket_comments ticket_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.ticket_comments
    ADD CONSTRAINT ticket_comments_pkey PRIMARY KEY (id);


--
-- Name: tickets tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: devices_code_key; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE UNIQUE INDEX devices_code_key ON public.devices USING btree (code);


--
-- Name: inventory_items_code_key; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE UNIQUE INDEX inventory_items_code_key ON public.inventory_items USING btree (code);


--
-- Name: inventory_transactions_created_at_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX inventory_transactions_created_at_idx ON public.inventory_transactions USING btree (created_at);


--
-- Name: inventory_transactions_item_id_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX inventory_transactions_item_id_idx ON public.inventory_transactions USING btree (item_id);


--
-- Name: inventory_transactions_operator_id_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX inventory_transactions_operator_id_idx ON public.inventory_transactions USING btree (operator_id);


--
-- Name: inventory_transactions_technician_id_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX inventory_transactions_technician_id_idx ON public.inventory_transactions USING btree (technician_id);


--
-- Name: inventory_transfers_created_at_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX inventory_transfers_created_at_idx ON public.inventory_transfers USING btree (created_at);


--
-- Name: inventory_transfers_requester_id_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX inventory_transfers_requester_id_idx ON public.inventory_transfers USING btree (requester_id);


--
-- Name: inventory_transfers_status_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX inventory_transfers_status_idx ON public.inventory_transfers USING btree (status);


--
-- Name: operation_logs_ticket_id_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX operation_logs_ticket_id_idx ON public.operation_logs USING btree (ticket_id);


--
-- Name: operation_logs_user_id_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX operation_logs_user_id_idx ON public.operation_logs USING btree (user_id);


--
-- Name: requisitions_created_at_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX requisitions_created_at_idx ON public.requisitions USING btree (created_at);


--
-- Name: requisitions_requester_id_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX requisitions_requester_id_idx ON public.requisitions USING btree (requester_id);


--
-- Name: requisitions_status_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX requisitions_status_idx ON public.requisitions USING btree (status);


--
-- Name: system_configs_key_key; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE UNIQUE INDEX system_configs_key_key ON public.system_configs USING btree (key);


--
-- Name: technician_inventory_item_id_user_id_key; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE UNIQUE INDEX technician_inventory_item_id_user_id_key ON public.technician_inventory USING btree (item_id, user_id);


--
-- Name: technician_inventory_user_id_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX technician_inventory_user_id_idx ON public.technician_inventory USING btree (user_id);


--
-- Name: tickets_assignee_id_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX tickets_assignee_id_idx ON public.tickets USING btree (assignee_id);


--
-- Name: tickets_created_at_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX tickets_created_at_idx ON public.tickets USING btree (created_at);


--
-- Name: tickets_device_id_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX tickets_device_id_idx ON public.tickets USING btree (device_id);


--
-- Name: tickets_priority_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX tickets_priority_idx ON public.tickets USING btree (priority);


--
-- Name: tickets_status_idx; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE INDEX tickets_status_idx ON public.tickets USING btree (status);


--
-- Name: tickets_ticket_no_key; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE UNIQUE INDEX tickets_ticket_no_key ON public.tickets USING btree (ticket_no);


--
-- Name: users_phone_key; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE UNIQUE INDEX users_phone_key ON public.users USING btree (phone);


--
-- Name: users_username_key; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE UNIQUE INDEX users_username_key ON public.users USING btree (username);


--
-- Name: users_wx_open_id_key; Type: INDEX; Schema: public; Owner: tianwang
--

CREATE UNIQUE INDEX users_wx_open_id_key ON public.users USING btree (wx_open_id);


--
-- Name: device_categories device_categories_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.device_categories
    ADD CONSTRAINT device_categories_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.device_categories(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: devices devices_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.device_categories(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: inventory_transactions inventory_transactions_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_transactions
    ADD CONSTRAINT inventory_transactions_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: inventory_transactions inventory_transactions_operator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_transactions
    ADD CONSTRAINT inventory_transactions_operator_id_fkey FOREIGN KEY (operator_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: inventory_transactions inventory_transactions_technician_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_transactions
    ADD CONSTRAINT inventory_transactions_technician_id_fkey FOREIGN KEY (technician_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: inventory_transactions inventory_transactions_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_transactions
    ADD CONSTRAINT inventory_transactions_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: inventory_transfers inventory_transfers_approver_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_transfers
    ADD CONSTRAINT inventory_transfers_approver_id_fkey FOREIGN KEY (approver_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: inventory_transfers inventory_transfers_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_transfers
    ADD CONSTRAINT inventory_transfers_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: inventory_transfers inventory_transfers_requester_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_transfers
    ADD CONSTRAINT inventory_transfers_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: inventory_transfers inventory_transfers_to_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.inventory_transfers
    ADD CONSTRAINT inventory_transfers_to_user_id_fkey FOREIGN KEY (to_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: operation_logs operation_logs_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.operation_logs
    ADD CONSTRAINT operation_logs_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: operation_logs operation_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.operation_logs
    ADD CONSTRAINT operation_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: requisition_items requisition_items_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.requisition_items
    ADD CONSTRAINT requisition_items_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: requisition_items requisition_items_requisition_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.requisition_items
    ADD CONSTRAINT requisition_items_requisition_id_fkey FOREIGN KEY (requisition_id) REFERENCES public.requisitions(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: requisitions requisitions_approver_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.requisitions
    ADD CONSTRAINT requisitions_approver_id_fkey FOREIGN KEY (approver_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: requisitions requisitions_requester_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.requisitions
    ADD CONSTRAINT requisitions_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: requisitions requisitions_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.requisitions
    ADD CONSTRAINT requisitions_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: technician_inventory technician_inventory_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.technician_inventory
    ADD CONSTRAINT technician_inventory_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: technician_inventory technician_inventory_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.technician_inventory
    ADD CONSTRAINT technician_inventory_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ticket_attachments ticket_attachments_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.ticket_attachments
    ADD CONSTRAINT ticket_attachments_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ticket_comments ticket_comments_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.ticket_comments
    ADD CONSTRAINT ticket_comments_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ticket_comments ticket_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.ticket_comments
    ADD CONSTRAINT ticket_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: tickets tickets_assignee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_assignee_id_fkey FOREIGN KEY (assignee_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: tickets tickets_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: tickets tickets_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tianwang
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict WxDB3Ntr96koyBKljHdRKJSkMMcDXbakcA1jSn2qdQY6iDj2lqVaGZCvTIisqyt

