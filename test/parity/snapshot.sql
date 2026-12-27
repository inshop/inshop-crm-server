--
-- PostgreSQL database dump
--

\restrict iWp4hIeFmhmgAn45g1H7FqMQzLgrnI2fy2TWQClGK4tBAXYKeYSmI8WcNfi3I5l

-- Dumped from database version 13.23 (Debian 13.23-1.pgdg13+1)
-- Dumped by pg_dump version 13.23 (Debian 13.23-1.pgdg13+1)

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

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: address; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.address (
    id integer NOT NULL,
    country_id integer,
    client_id integer,
    city character varying(255) DEFAULT NULL::character varying,
    region character varying(255) DEFAULT NULL::character varying,
    district character varying(255) DEFAULT NULL::character varying,
    post_code character varying(255) DEFAULT NULL::character varying,
    street character varying(255) DEFAULT NULL::character varying,
    building character varying(255) DEFAULT NULL::character varying,
    apartment character varying(255) DEFAULT NULL::character varying,
    comment character varying(255) DEFAULT NULL::character varying,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: address_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.address_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: client; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.client (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    username character varying(255) NOT NULL,
    password character varying(64) NOT NULL,
    token text,
    token_created_at timestamp(0) without time zone DEFAULT NULL::timestamp without time zone,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: client_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.client_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: client_label; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.client_label (
    client_id integer NOT NULL,
    label_id integer NOT NULL
);


--
-- Name: contact; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contact (
    id integer NOT NULL,
    contact_type_id integer,
    client_id integer,
    value character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: contact_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.contact_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: contact_type; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contact_type (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: contact_type_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.contact_type_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: country; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.country (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: country_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.country_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: doctrine_migration_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctrine_migration_versions (
    version character varying(191) NOT NULL,
    executed_at timestamp(0) without time zone DEFAULT NULL::timestamp without time zone,
    execution_time integer
);


--
-- Name: document; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.document (
    id integer NOT NULL,
    client_id integer,
    name character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: document_file; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.document_file (
    document_id integer NOT NULL,
    file_id integer NOT NULL
);


--
-- Name: document_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.document_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: file; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.file (
    id integer NOT NULL,
    content_url character varying(255) DEFAULT NULL::character varying,
    size character varying(255) DEFAULT NULL::character varying,
    mime_type character varying(255) DEFAULT NULL::character varying,
    original_name character varying(255) DEFAULT NULL::character varying,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: file_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.file_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: group; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."group" (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: group_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.group_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: group_role; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.group_role (
    group_id integer NOT NULL,
    role_id integer NOT NULL
);


--
-- Name: history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.history (
    id integer NOT NULL,
    action character varying(8) NOT NULL,
    logged_at timestamp(0) without time zone NOT NULL,
    object_id character varying(64) DEFAULT NULL::character varying,
    object_class character varying(255) NOT NULL,
    version integer NOT NULL,
    data text,
    username character varying(255) DEFAULT NULL::character varying
);


--
-- Name: COLUMN history.data; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.history.data IS '(DC2Type:array)';


--
-- Name: history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: label; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.label (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: label_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.label_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: language; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.language (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    code character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: language_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.language_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: module; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.module (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: module_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.module_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: project; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project (
    id integer NOT NULL,
    client_id integer,
    status_id integer,
    type_id integer,
    name character varying(255) NOT NULL,
    description text,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: project_document; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_document (
    project_id integer NOT NULL,
    document_id integer NOT NULL
);


--
-- Name: project_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.project_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: project_status; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_status (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: project_status_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.project_status_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: project_type; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.project_type (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: project_type_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.project_type_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refresh_tokens (
    id integer NOT NULL,
    refresh_token character varying(128) NOT NULL,
    username character varying(255) NOT NULL,
    valid timestamp(0) without time zone NOT NULL
);


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.refresh_tokens_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: role; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.role (
    id integer NOT NULL,
    module_id integer,
    name character varying(255) NOT NULL,
    role character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: role_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.role_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: task; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.task (
    id integer NOT NULL,
    project_id integer NOT NULL,
    assignee_id integer,
    status_id integer,
    name character varying(255) NOT NULL,
    description text,
    deadline date NOT NULL,
    time_estimated double precision DEFAULT '0'::double precision NOT NULL,
    time_spent double precision DEFAULT '0'::double precision NOT NULL,
    google_event_id character varying(255) DEFAULT NULL::character varying,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: task_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.task_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: task_status; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.task_status (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: task_status_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.task_status_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."user" (
    id integer NOT NULL,
    language_id integer,
    username character varying(255) NOT NULL,
    password character varying(64) NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    is_google_sync_enabled boolean,
    google_access_token text,
    google_calendars text,
    google_calendar_id character varying(255) DEFAULT NULL::character varying,
    created_at timestamp(0) without time zone NOT NULL,
    updated_at timestamp(0) without time zone NOT NULL,
    created_by character varying(255) DEFAULT NULL::character varying,
    updated_by character varying(255) DEFAULT NULL::character varying,
    is_active boolean NOT NULL
);


--
-- Name: user_group; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_group (
    user_id integer NOT NULL,
    group_id integer NOT NULL
);


--
-- Name: user_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Data for Name: address; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.address (id, country_id, client_id, city, region, district, post_code, street, building, apartment, comment, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	2	2	West Ricky	42575 Powlowski Gardens\nCroninview, CT 47542	24051 Carlee Junction Apt. 380\nNew Dominique, DC 02029-7104	39472	779 Bernhard Haven Suite 660	140	101	Kaci Eichmann	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
2	4	8	Hartmannchester	2652 Wunsch Junction Suite 244\nLake Alphonso, NC 48871-1795	335 Alfredo Mountain\nMarquesburgh, CA 75974-0618	66298	7454 Lueilwitz Keys Apt. 197	1	68	Dr. Owen Schumm	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
3	4	8	Sophiastad	25596 Lakin Port Apt. 508\nAniyahton, WA 14977-7533	470 Grady Ramp\nAracelishire, ME 20566-9503	99192-3992	296 August Lodge Suite 415	179	65	Trudie Gislason	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
4	3	4	Kristystad	4043 Susie Square Suite 058\nDarrinview, LA 45395	27885 O'Keefe Flats\nRodriguezside, WA 65997	39686	90382 Kelsie Ferry Apt. 140	150	3	Ms. Retha Steuber MD	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
5	1	7	North Rose	30560 Keira Hills\nLake Markport, FL 19803-2987	9675 Bradtke Streets\nKirkport, WI 88356-4557	25592-6024	72508 Cara Tunnel Suite 365	184	168	Kaci Homenick	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
6	2	10	Eulafort	69502 Steuber Corner Suite 261\nImogenefort, MS 01770	9079 Hayes Keys Suite 253\nSouth Hestermouth, AZ 61646	53339	17212 Rempel Burgs Suite 197	19	97	Chaya Shanahan	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
7	1	2	Ondrickatown	5909 Dasia Hill Suite 583\nSouth Sylvia, NV 28812-1310	2276 Lilyan Crest Apt. 612\nRempelburgh, MT 42262	83328	45371 Aniya Forges	94	53	Judson Schumm	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
8	3	7	Pacochabury	291 Susie Loaf Apt. 426\nTeresaburgh, CA 28332-7091	167 Bart Curve\nPort Loisborough, AZ 10113-8213	19995	479 Palma Views Suite 353	101	73	Miss Natasha Ankunding	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
9	3	10	Candidaville	63887 Augustus Cliffs Suite 879\nNorth Fannyside, CT 68336	195 Hand Mountain Suite 853\nNorth Price, ID 81071-6308	74122-9551	57775 Yoshiko Mills Suite 208	38	50	Miss Mikayla Haley PhD	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
10	5	5	Lincolntown	7464 Hand Lane\nNorth Zionmouth, AR 88464-7753	2723 Twila Stravenue\nSouth Orion, ND 25898	03245	240 Ethan Fall	67	140	Miss Baby Cruickshank	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
11	5	5	Marcofurt	61246 Gaylord Viaduct Apt. 608\nGermainemouth, IL 19398	250 Grady Locks\nPort Brittanybury, AL 18387	48028-9998	2980 Orval Pine Suite 056	172	152	Letha Lindgren V	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
12	3	6	Osinskiside	890 Winnifred Locks Apt. 011\nWest Jayda, LA 47919-5690	2296 Dorothea Crest\nLake Maximilliaborough, MD 53002-8555	19440	165 Elda Road	48	140	Howard Streich	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
13	1	6	Vicenteburgh	58725 Antonina Union\nPort Orion, MD 76079-6785	656 Bechtelar Hills\nO'Konland, NM 06493-7741	40903	607 Strosin Mews Apt. 575	133	144	Tressie Schuppe	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
14	4	1	New Cordell	5881 Pearlie Views Apt. 510\nJalonberg, IL 82833-4049	254 Monahan Lakes Suite 771\nKertzmannview, OK 75226	87432-3578	872 Torphy Rapids Suite 552	84	81	Lloyd Wehner Sr.	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
15	5	2	Jadaside	4526 Selena Union\nLisandrostad, PA 59255	85374 Sienna Ports Apt. 588\nTrompside, HI 62562-0374	18175	83068 Marlon Harbors	96	17	Savanah Klein	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
16	1	3	Savionport	668 Ullrich Neck Suite 073\nOttisburgh, WA 79655-5972	558 Leonora Cliffs\nEast Henribury, MD 64598	36798	25759 Christiansen Drive	26	53	Jarrod Harris	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
17	1	2	Hudsonshire	595 Hickle Port\nDougmouth, IL 43277-9219	66843 Bradtke Field Suite 583\nWest Shanny, AR 74659	76465-6734	339 Olin Dam	177	64	Dana Medhurst	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
18	3	6	Petershire	8645 Lavina Trail\nJostad, NJ 48392	4358 Klocko Walk\nMeaganville, NY 30500-4445	91441-1016	2161 Emilie Creek Suite 558	186	126	Lois Schumm	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
19	5	5	Tillmanburgh	8179 Heaney Lights\nSavanahbury, ID 10092	97694 Brown Corners Apt. 303\nRustyside, CO 75291	40708-1362	98666 Elody Views	142	18	Dr. Furman Sporer DDS	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
20	5	7	Lake Aryannaburgh	316 Ralph Canyon Suite 187\nEast Antonettaport, TX 62525-4751	6115 Damian Inlet\nWest Valliemouth, SD 38980	35616	6280 Kenton Gardens Apt. 540	145	53	Eliezer Toy	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
21	3	10	Port Noreneshire	7124 Marilie Lights\nKochberg, IA 96206	7174 Bruen Islands Suite 299\nWest Alice, OK 70579	57920-3351	6653 Tillman Cliffs Apt. 086	153	13	Mateo Stamm	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
22	3	8	Agnesville	207 Friesen Branch\nWinonaport, OR 35665-0365	525 Mortimer View Suite 951\nNorth Keegan, AL 39275	65331-9730	12009 Isidro Neck Suite 483	45	193	Jess Kuhn II	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
23	3	2	South Libbie	425 Lance Turnpike Suite 082\nMichaelbury, GA 36704-8917	236 Becker Station Apt. 007\nNew Otisberg, CA 76307	80406	4377 Mustafa Glen	192	164	Dimitri Dach	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
24	3	10	West Kiera	12021 Klocko Crossing Apt. 017\nPort Laceyfurt, WY 04345-7740	92578 Moises Mall\nBeahantown, WV 74264-6718	27109	763 Bogisich Overpass Suite 865	96	177	Colin Mosciski	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
25	1	2	New Hadley	29428 Moises Loaf Suite 077\nSchillerville, NC 00123	4981 Rocky Viaduct Apt. 508\nNew Santos, OK 86610-0231	87895-3737	98365 Lizzie Villages Apt. 620	167	174	Ardith Prohaska	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
26	4	7	Lake Bell	55155 Cormier Forges Suite 737\nFlorencioport, WI 53210-7075	41241 Marcelo Junctions\nPort Calebtown, GA 20199-5377	44887-3052	8394 Lacey Heights Suite 801	81	76	Justus Hegmann	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
27	1	8	New Edytheborough	4837 Walter Greens Apt. 228\nSouth Dorianland, SC 37949	71505 Beulah Mews\nMacychester, NH 00808-9586	41485	1075 Harley Station	28	149	Mrs. Alysson Walsh Sr.	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
28	5	2	Brownberg	8993 Felicia Summit\nJailynton, NJ 13040-9176	524 Cornelius Spring\nNew Janicestad, VT 32851-0018	35483-3336	6408 Ritchie Fall	47	135	Harrison Tremblay	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
29	3	9	South Angelitatown	9847 Chasity Crossroad Suite 899\nRaleighchester, MI 24931	759 DuBuque Wells\nLake Mozellechester, IL 90946-6034	54045	20345 Reichel Circle Apt. 683	63	67	Ms. Kimberly Berge	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
30	4	3	Freidaberg	6966 Agustin Manors Apt. 578\nLake Mariah, CA 62113	103 Marjory Groves Apt. 747\nRutherfordview, OK 99058-1575	34999-9084	203 Towne Ramp Suite 556	140	18	Nicklaus Hand	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
31	3	1	Pfannerstilltown	51559 Hermann Forest\nRueckerland, ID 20964-1850	21018 Kamron Gardens Suite 496\nPort Ivy, UT 31646	91459-0274	3429 Kozey Isle	125	105	Maurine Thompson	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
32	2	6	Clemensstad	80714 Otilia Springs Suite 787\nJacobishire, MA 62753	60363 Gottlieb Hill\nUptonfort, DE 70759	01577	9426 Keenan Track Apt. 683	76	165	Kathlyn Veum	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
33	4	2	New Cassandreshire	9947 Abernathy Crest Apt. 908\nRennermouth, WI 36239	4640 Emiliano Mission Suite 837\nWest Simone, IL 56577	37335	16748 Runolfsdottir Oval	77	166	Kristian Nolan	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
34	4	10	Jakubowskiview	671 McCullough Courts Suite 916\nNorth Darrinview, NY 15364	9192 Halvorson Divide Apt. 586\nConnburgh, NY 92058	35498-9290	8693 Mante Greens	48	6	Rosa Koelpin	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
35	4	10	East Lilyanstad	34752 Kub Greens Apt. 045\nLeoniemouth, IA 69001	373 Glennie Fort\nNew Rosie, MS 70847-5221	96727	62648 Kayla Street	83	173	Dr. Karli Osinski I	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
36	5	4	Haagburgh	94225 Georgiana Drives\nNew Keanu, MT 73219	939 Anibal Shoals\nSouth Rylee, DC 12227	13710	19400 Kerluke Square	135	185	Ms. Bryana Haley DVM	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
37	1	3	East Wilfred	486 Gulgowski Corner Apt. 033\nLake Jaquan, MD 50234	526 Conroy Pass\nSwiftburgh, IL 84284-9380	64390	107 Arjun Falls	192	105	Lilla Lakin PhD	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
38	2	10	Domenickchester	51817 Hilbert Ridge\nGoldnerside, CT 50921-6135	272 Marjorie Streets\nNorth Julia, NM 69251	75024	1779 Turner Causeway	95	151	Tremaine Wunsch MD	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
39	5	8	Florineton	4152 Kelley River\nNew Renee, IL 66851-2542	455 Bins Squares\nLake Litzy, OR 90013	66680	6125 Bell Isle Apt. 110	71	6	Mrs. Cristal Schumm Sr.	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
40	1	8	Maceybury	3359 Bailey Heights\nMaciport, WV 01732-4768	559 Richie Green\nOndrickaland, KY 99133	92104-1814	29899 Salvatore Valleys Apt. 029	105	105	Johnpaul Buckridge	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
41	3	1	East Frances	5460 Sallie Divide\nBlockville, SD 03525	373 Rodriguez Radial Suite 706\nNorth Maverickstad, VA 80707-4853	90559-2093	358 Alessia Station Suite 296	140	147	Prof. Charlene McDermott III	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
42	3	9	Adamhaven	42532 Sandra Flat\nNorth Joy, FL 48917-6152	80459 Towne Cove\nIsmaelchester, OK 26070	79988-4639	13636 Zackery Greens	22	37	Nikki Gaylord	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
43	5	2	Betteside	4217 Augustus Square\nOrlandchester, OK 34760	7096 Crona Curve Suite 310\nLake Reinholdburgh, NH 28507-7617	04206	8262 Trantow Springs Suite 443	132	33	Justyn Ruecker	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
44	5	8	Hansenchester	52137 Feest Walk Apt. 218\nNew Lillyberg, PA 50749-6669	25461 Macejkovic Land\nLake Carlee, ID 25139-8068	41465-5394	724 Barton Forges	13	185	Deondre Lindgren	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
45	5	5	Hildaborough	3082 Rohan Bridge\nOliverberg, ND 30165-2077	54463 Elmore Wells Suite 821\nEast Aliyahborough, NH 82968-1214	36054-8494	61398 Romaguera Valleys Apt. 646	48	39	Rosemarie Hayes	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
46	4	8	Schustertown	25290 Krystel Prairie\nSouth Giovanni, CA 96891	7314 Pauline Route Suite 732\nEast Kirstenville, TN 36304	11120-5859	99211 Amira Viaduct	152	135	Avery Glover	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
47	1	3	North Emerald	805 Kamille Ports Apt. 495\nNorth Ivaland, WV 25591-9485	89714 Lubowitz Passage\nManuelland, WI 03993	62656	38018 Metz Viaduct	72	118	Dale Macejkovic	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
48	2	3	South Glendafurt	2224 Alysa Walks\nGulgowskiberg, IL 09042-8800	229 Davonte Roads Apt. 487\nNorth Angelica, NM 99575	36783-7581	49792 Mariela Well	158	34	Lane Torp	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
49	1	1	Baileyborough	30638 Prohaska Springs Apt. 396\nStanport, FL 94436	928 Bartoletti Trail Suite 067\nHaleyberg, NE 97383-0614	59502-3664	184 Yundt Oval	152	71	Grace Little	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
50	2	4	Bartolettiport	151 Maurice Coves\nWest Dashawnstad, WI 13949	8612 Janie Harbor Suite 813\nNew Loyce, MO 00913	16486	784 Bosco Lodge	104	88	Jamil Medhurst	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
\.


--
-- Data for Name: client; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.client (id, name, description, username, password, token, token_created_at, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	Vivienne Jerde	Voluptates velit voluptate vel reprehenderit voluptates corporis. Aliquam mollitia quam distinctio voluptas tempore rem.	mara82@kautzer.biz	653f40ffc391c474d18fdac2f68af513	9553010621259	2026-01-15 12:00:01	2026-01-06 01:59:46	2026-01-15 12:00:01	\N	\N	t
2	Timmothy Labadie	Possimus eaque totam voluptas veritatis. Nihil quidem aliquid consequuntur aut aut qui alias.	gerhold.godfrey@yahoo.com	9849e4f0d8a23313a07f18e79c1b4a6c	5618752639895	2026-01-15 12:00:01	2026-01-03 13:02:22	2026-01-15 12:00:01	\N	\N	t
3	Elmore Luettgen	Quae et et necessitatibus qui sed. Sed itaque at inventore et voluptatem.	aurelio.mitchell@gmail.com	c7d9d2360bede512f98cef8050c0354f	7806400568736	2026-01-15 12:00:01	2025-12-31 08:44:35	2026-01-15 12:00:01	\N	\N	t
4	Annabel Greenholt	Dignissimos iusto earum minima dolorem. Sapiente harum est dolorum. Molestiae sed alias beatae quaerat. Et deleniti qui fugit minima.	kemmer.onie@gmail.com	bb7dfae695e85815af084ac16f760d45	1572513904483	2026-01-15 12:00:01	2026-01-05 23:16:37	2026-01-15 12:00:01	\N	\N	t
5	Jameson Hirthe	Labore aut vel aut dolor impedit expedita eius. Est qui vero qui beatae nam doloremque recusandae.	ldaniel@langosh.info	9ad0a6918187d28cbe835031a58cba73	6819068398875	2026-01-15 12:00:01	2025-12-18 19:11:47	2026-01-15 12:00:01	\N	\N	t
6	Elliott Hahn	Et aut aut ex impedit. Sed dolor voluptatibus rem quis quae. Quaerat voluptate nisi aliquid quia eius fugiat. Ipsam consequatur minima quaerat vitae sit. Tempora doloribus tempora dolorem corporis.	kelli61@boyer.biz	3944c88d2229b438f1a95ed212d9d618	1680270217392	2026-01-15 12:00:01	2026-01-13 19:32:03	2026-01-15 12:00:01	\N	\N	t
7	Marisol Schaden	Maxime sint recusandae quis omnis iste hic ipsam. In ipsum iusto ab qui mollitia ipsum et. Mollitia harum voluptate quod a tenetur cum possimus ipsum. Ex quis est unde aliquam quas.	maximillian48@gmail.com	ab32b546e7061a74587d1623274c3231	2254201689412	2026-01-15 12:00:01	2025-12-18 05:14:19	2026-01-15 12:00:01	\N	\N	t
8	D'angelo Lowe	Facere error ratione illo eos. Quia aut nemo aut. Porro repellat cupiditate ipsum. Aspernatur velit ut neque perferendis sint. Tempora sint quae sapiente nobis est molestiae.	daniela.olson@cormier.com	f9b0afb52f736c0ff101041702888c25	1888664482320	2026-01-15 12:00:01	2025-12-28 02:35:14	2026-01-15 12:00:01	\N	\N	t
9	Shanie Nolan	Sit distinctio aut itaque voluptatibus quasi. Quos et eum rerum. Odio dolorem rerum enim dolorem nam eum facere. Quibusdam tempore ut laborum omnis facilis quia sapiente incidunt.	huel.jessica@yahoo.com	b87c85ddf2a9193cf369e475963570c0	7426153865137	2026-01-15 12:00:01	2026-01-03 15:25:10	2026-01-15 12:00:01	\N	\N	t
10	Anabel Lakin	Accusantium non sed quo fugit mollitia. Quis iure enim ut sequi. Necessitatibus nobis sed quo vel facilis.	mayert.frederique@gmail.com	720e68a6135069bbb4cc12d7020b4577	1948402460291	2026-01-15 12:00:01	2026-01-08 06:22:01	2026-01-15 12:00:01	\N	\N	t
\.


--
-- Data for Name: client_label; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.client_label (client_id, label_id) FROM stdin;
\.


--
-- Data for Name: contact; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.contact (id, contact_type_id, client_id, value, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	1	1	(312) 617-9823	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
2	2	1	gerda23@gmail.com	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
3	1	2	+15517016613	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
4	2	2	velda87@yahoo.com	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
5	1	3	+1-559-419-1285	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
6	2	3	cesar15@gmail.com	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
7	1	4	845.683.3009	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
8	2	4	eino53@koelpin.org	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
9	1	5	1-971-629-2309	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
10	2	5	wvon@gmail.com	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
11	1	6	(434) 252-8646	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
12	2	6	rhiannon90@rowe.biz	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
13	1	7	+1-425-679-7465	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
14	2	7	arianna.dickens@smith.com	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
15	1	8	+1.820.384.1015	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
16	2	8	lowe.abigail@collins.info	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
17	1	9	1-913-990-2227	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
18	2	9	kallie.okon@gmail.com	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
19	1	10	+1-513-540-9843	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
20	2	10	marjory.harber@homenick.com	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
\.


--
-- Data for Name: contact_type; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.contact_type (id, name, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	Phone	2018-06-16 11:56:28	2018-06-16 11:56:28	\N	\N	t
2	Mobile	2018-06-16 11:56:39	2018-06-16 11:56:39	\N	\N	t
3	Fax	2018-06-16 11:56:39	2018-06-16 11:56:39	\N	\N	t
4	Email	2018-06-16 11:56:39	2018-06-16 11:56:39	\N	\N	t
5	WWW	2018-06-16 11:56:28	2018-06-16 11:56:28	\N	\N	t
\.


--
-- Data for Name: country; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.country (id, name, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	Liechtenstein	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
2	Mongolia	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
3	Mayotte	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
4	Kazakhstan	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
5	Kuwait	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
\.


--
-- Data for Name: doctrine_migration_versions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.doctrine_migration_versions (version, executed_at, execution_time) FROM stdin;
DoctrineMigrations\\Version20180624121015	2026-01-15 12:00:00	4
DoctrineMigrations\\Version20180719203044	2026-01-15 12:00:00	2
DoctrineMigrations\\Version20180729170556	2026-01-15 12:00:00	3
DoctrineMigrations\\Version20210120111431	2026-01-15 12:00:00	2
\.


--
-- Data for Name: document; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.document (id, client_id, name, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	1	White	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
2	1	PapayaWhip	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
3	1	MediumOrchid	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
4	1	Maroon	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
5	1	Maroon	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
6	1	Purple	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
7	1	BurlyWood	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
8	1	Navy	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
9	1	SlateBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
10	2	DarkMagenta	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
11	2	SpringGreen	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
12	2	SlateGray	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
13	2	DarkViolet	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
14	2	PaleGoldenRod	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
15	2	SteelBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
16	2	DarkGreen	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
17	2	Moccasin	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
18	2	LightGray	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
19	3	Navy	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
20	3	DimGrey	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
21	3	LawnGreen	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
22	3	LightGoldenRodYellow	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
23	3	AntiqueWhite	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
24	3	LightBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
25	3	LavenderBlush	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
26	3	MistyRose	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
27	3	Thistle	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
28	4	Orchid	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
29	4	IndianRed	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
30	4	Salmon	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
31	4	MediumSlateBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
32	4	BlanchedAlmond	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
33	4	PaleGoldenRod	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
34	4	DarkMagenta	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
35	4	MistyRose	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
36	4	GoldenRod	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
37	5	Blue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
38	5	DarkOliveGreen	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
39	5	Moccasin	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
40	5	SlateBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
41	5	DimGrey	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
42	5	LavenderBlush	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
43	5	DarkSalmon	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
44	5	Chocolate	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
45	5	DarkOrchid	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
46	6	Silver	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
47	6	LightPink	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
48	6	LawnGreen	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
49	6	Coral	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
50	6	DarkOrchid	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
51	6	LightBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
52	6	Red	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
53	6	LightCoral	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
54	6	PaleGreen	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
55	7	GreenYellow	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
56	7	Violet	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
57	7	Gray	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
58	7	SkyBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
59	7	SaddleBrown	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
60	7	SteelBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
61	7	HoneyDew	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
62	7	DarkSlateGray	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
63	7	DarkGoldenRod	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
64	8	Plum	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
65	8	Yellow	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
66	8	DodgerBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
67	8	Green	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
68	8	Ivory	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
69	8	Moccasin	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
70	8	LightPink	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
71	8	DarkOrchid	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
72	8	PapayaWhip	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
73	9	Azure	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
74	9	Yellow	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
75	9	Navy	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
76	9	DarkSalmon	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
77	9	Crimson	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
78	9	HoneyDew	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
79	9	Purple	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
80	9	Chocolate	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
81	9	PowderBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
82	10	Brown	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
83	10	RoyalBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
84	10	LemonChiffon	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
85	10	DarkOrchid	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
86	10	SandyBrown	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
87	10	MediumPurple	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
88	10	PaleGreen	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
89	10	PaleGoldenRod	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
90	10	DarkBlue	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
\.


--
-- Data for Name: document_file; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.document_file (document_id, file_id) FROM stdin;
1	12
2	3
3	12
4	4
5	11
6	7
7	20
8	12
9	9
10	1
11	14
12	4
13	6
14	10
15	13
16	2
17	4
18	9
19	1
20	17
21	10
22	2
23	1
24	12
25	11
26	1
27	1
28	19
29	4
30	3
31	12
32	20
33	16
34	9
35	19
36	17
37	17
38	6
39	1
40	6
41	17
42	13
43	8
44	6
45	9
46	16
47	6
48	1
49	6
50	1
51	18
52	8
53	7
54	13
55	2
56	14
57	19
58	13
59	1
60	5
61	13
62	4
63	13
64	18
65	19
66	1
67	17
68	19
69	13
70	13
71	17
72	6
73	12
74	17
75	20
76	7
77	20
78	16
79	11
80	9
81	1
82	16
83	1
84	5
85	17
86	3
87	8
88	2
89	14
90	16
\.


--
-- Data for Name: file; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.file (id, content_url, size, mime_type, original_name, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	testfile.txt	2117034391	plain/text	Cyril Ritchie	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
2	testfile.txt	61648851423	plain/text	Mrs. Imogene Bergstrom Jr.	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
3	testfile.txt	38049456867	plain/text	Breanne Tillman	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
4	testfile.txt	82694492819	plain/text	Aaliyah Satterfield	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
5	testfile.txt	1406763476	plain/text	Dedrick Littel	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
6	testfile.txt	119325835052	plain/text	Ms. Cordia Nienow	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
7	testfile.txt	112781895528	plain/text	Dr. Julia Hamill MD	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
8	testfile.txt	44877348408	plain/text	Jewel Rempel DVM	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
9	testfile.txt	23693031054	plain/text	Lourdes Smitham	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
10	testfile.txt	120114311679	plain/text	Keegan Leuschke	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
11	testfile.txt	106413974378	plain/text	Payton Bergnaum MD	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
12	testfile.txt	84911130586	plain/text	Jamir O'Conner	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
13	testfile.txt	1498635558	plain/text	Callie Kreiger I	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
14	testfile.txt	53978560409	plain/text	Mr. Kelvin Runolfsson	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
15	testfile.txt	23584523256	plain/text	Roscoe Murphy Sr.	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
16	testfile.txt	85504136824	plain/text	Caroline Miller	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
17	testfile.txt	50984145755	plain/text	Elinor Lynch	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
18	testfile.txt	53634319462	plain/text	Ezra Stoltenberg	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
19	testfile.txt	31396832052	plain/text	Janelle Windler	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
20	testfile.txt	94253553447	plain/text	Freida Kuvalis	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
\.


--
-- Data for Name: group; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."group" (id, name, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	Demo	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
\.


--
-- Data for Name: group_role; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.group_role (group_id, role_id) FROM stdin;
1	1
1	2
1	3
1	4
1	5
1	6
1	7
1	8
1	9
1	10
1	11
1	12
1	13
1	14
1	15
1	16
1	17
1	18
1	19
1	20
1	21
1	22
1	23
1	24
1	25
1	26
1	27
1	28
1	29
1	30
1	31
1	32
1	33
1	34
1	35
1	36
1	37
1	38
1	39
1	40
1	41
1	42
1	43
1	44
1	45
1	46
1	47
1	48
1	49
1	50
1	51
1	52
1	53
1	54
1	55
1	56
1	57
1	58
1	59
1	60
1	61
1	62
1	63
1	64
1	65
1	66
1	67
1	68
1	69
1	70
1	71
1	72
1	73
1	74
1	75
1	76
1	77
1	78
1	79
1	80
1	81
1	82
1	83
1	84
1	85
1	86
1	87
1	88
1	89
1	90
1	91
\.


--
-- Data for Name: history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.history (id, action, logged_at, object_id, object_class, version, data, username) FROM stdin;
1	create	2026-01-15 12:00:00	1	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:1:"1";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:10:"2117034391";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:13:"Cyril Ritchie";s:8:"isActive";s:3:"yes";}	Unknown
2	create	2026-01-15 12:00:00	2	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:1:"2";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"61648851423";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:26:"Mrs. Imogene Bergstrom Jr.";s:8:"isActive";s:3:"yes";}	Unknown
3	create	2026-01-15 12:00:00	3	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:1:"3";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"38049456867";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:15:"Breanne Tillman";s:8:"isActive";s:3:"yes";}	Unknown
4	create	2026-01-15 12:00:00	4	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:1:"4";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"82694492819";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:19:"Aaliyah Satterfield";s:8:"isActive";s:3:"yes";}	Unknown
5	create	2026-01-15 12:00:00	5	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:1:"5";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:10:"1406763476";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:14:"Dedrick Littel";s:8:"isActive";s:3:"yes";}	Unknown
6	create	2026-01-15 12:00:00	6	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:1:"6";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:12:"119325835052";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:17:"Ms. Cordia Nienow";s:8:"isActive";s:3:"yes";}	Unknown
7	create	2026-01-15 12:00:00	7	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:1:"7";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:12:"112781895528";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:19:"Dr. Julia Hamill MD";s:8:"isActive";s:3:"yes";}	Unknown
8	create	2026-01-15 12:00:00	8	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:1:"8";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"44877348408";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:16:"Jewel Rempel DVM";s:8:"isActive";s:3:"yes";}	Unknown
9	create	2026-01-15 12:00:00	9	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:1:"9";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"23693031054";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:15:"Lourdes Smitham";s:8:"isActive";s:3:"yes";}	Unknown
10	create	2026-01-15 12:00:00	10	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"10";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:12:"120114311679";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:15:"Keegan Leuschke";s:8:"isActive";s:3:"yes";}	Unknown
11	create	2026-01-15 12:00:00	11	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"11";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:12:"106413974378";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:18:"Payton Bergnaum MD";s:8:"isActive";s:3:"yes";}	Unknown
12	create	2026-01-15 12:00:00	12	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"12";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"84911130586";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:14:"Jamir O'Conner";s:8:"isActive";s:3:"yes";}	Unknown
13	create	2026-01-15 12:00:00	13	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"13";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:10:"1498635558";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:16:"Callie Kreiger I";s:8:"isActive";s:3:"yes";}	Unknown
14	create	2026-01-15 12:00:00	14	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"14";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"53978560409";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:21:"Mr. Kelvin Runolfsson";s:8:"isActive";s:3:"yes";}	Unknown
15	create	2026-01-15 12:00:00	15	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"15";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"23584523256";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:17:"Roscoe Murphy Sr.";s:8:"isActive";s:3:"yes";}	Unknown
16	create	2026-01-15 12:00:00	16	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"16";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"85504136824";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:15:"Caroline Miller";s:8:"isActive";s:3:"yes";}	Unknown
17	create	2026-01-15 12:00:00	17	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"17";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"50984145755";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:12:"Elinor Lynch";s:8:"isActive";s:3:"yes";}	Unknown
18	create	2026-01-15 12:00:00	18	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"18";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"53634319462";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:16:"Ezra Stoltenberg";s:8:"isActive";s:3:"yes";}	Unknown
19	create	2026-01-15 12:00:00	19	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"19";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"31396832052";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:15:"Janelle Windler";s:8:"isActive";s:3:"yes";}	Unknown
20	create	2026-01-15 12:00:00	20	App\\Entity\\File	1768478400	a:6:{s:2:"id";s:2:"20";s:10:"contentUrl";s:12:"testfile.txt";s:4:"size";s:11:"94253553447";s:8:"mimeType";s:10:"plain/text";s:12:"originalName";s:14:"Freida Kuvalis";s:8:"isActive";s:3:"yes";}	Unknown
21	create	2026-01-15 12:00:00	1	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:1:"1";s:4:"name";s:7:"Address";s:8:"isActive";s:3:"yes";}	Unknown
22	create	2026-01-15 12:00:00	1	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:1:"1";s:4:"name";s:4:"List";s:4:"role";s:17:"ROLE_ADDRESS_LIST";s:8:"isActive";s:3:"yes";}	Unknown
23	create	2026-01-15 12:00:00	2	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:1:"2";s:4:"name";s:6:"Create";s:4:"role";s:19:"ROLE_ADDRESS_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
24	create	2026-01-15 12:00:00	3	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:1:"3";s:4:"name";s:4:"Show";s:4:"role";s:17:"ROLE_ADDRESS_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
25	create	2026-01-15 12:00:00	4	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:1:"4";s:4:"name";s:6:"Update";s:4:"role";s:19:"ROLE_ADDRESS_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
26	create	2026-01-15 12:00:00	5	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:1:"5";s:4:"name";s:6:"Delete";s:4:"role";s:19:"ROLE_ADDRESS_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
27	create	2026-01-15 12:00:00	2	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:1:"2";s:4:"name";s:6:"Client";s:8:"isActive";s:3:"yes";}	Unknown
28	create	2026-01-15 12:00:00	6	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:1:"6";s:4:"name";s:4:"List";s:4:"role";s:16:"ROLE_CLIENT_LIST";s:8:"isActive";s:3:"yes";}	Unknown
29	create	2026-01-15 12:00:00	7	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:1:"7";s:4:"name";s:6:"Create";s:4:"role";s:18:"ROLE_CLIENT_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
30	create	2026-01-15 12:00:00	8	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:1:"8";s:4:"name";s:4:"Show";s:4:"role";s:16:"ROLE_CLIENT_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
31	create	2026-01-15 12:00:00	9	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:1:"9";s:4:"name";s:6:"Update";s:4:"role";s:18:"ROLE_CLIENT_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
32	create	2026-01-15 12:00:00	10	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"10";s:4:"name";s:6:"Delete";s:4:"role";s:18:"ROLE_CLIENT_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
33	create	2026-01-15 12:00:00	3	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:1:"3";s:4:"name";s:7:"Contact";s:8:"isActive";s:3:"yes";}	Unknown
34	create	2026-01-15 12:00:00	11	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"11";s:4:"name";s:4:"List";s:4:"role";s:17:"ROLE_CONTACT_LIST";s:8:"isActive";s:3:"yes";}	Unknown
35	create	2026-01-15 12:00:00	12	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"12";s:4:"name";s:6:"Create";s:4:"role";s:19:"ROLE_CONTACT_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
36	create	2026-01-15 12:00:00	13	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"13";s:4:"name";s:4:"Show";s:4:"role";s:17:"ROLE_CONTACT_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
37	create	2026-01-15 12:00:00	14	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"14";s:4:"name";s:6:"Update";s:4:"role";s:19:"ROLE_CONTACT_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
38	create	2026-01-15 12:00:00	15	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"15";s:4:"name";s:6:"Delete";s:4:"role";s:19:"ROLE_CONTACT_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
39	create	2026-01-15 12:00:00	4	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:1:"4";s:4:"name";s:12:"Contact type";s:8:"isActive";s:3:"yes";}	Unknown
40	create	2026-01-15 12:00:00	16	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"16";s:4:"name";s:4:"List";s:4:"role";s:22:"ROLE_CONTACT_TYPE_LIST";s:8:"isActive";s:3:"yes";}	Unknown
41	create	2026-01-15 12:00:00	17	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"17";s:4:"name";s:6:"Create";s:4:"role";s:24:"ROLE_CONTACT_TYPE_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
42	create	2026-01-15 12:00:00	18	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"18";s:4:"name";s:4:"Show";s:4:"role";s:22:"ROLE_CONTACT_TYPE_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
43	create	2026-01-15 12:00:00	19	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"19";s:4:"name";s:6:"Update";s:4:"role";s:24:"ROLE_CONTACT_TYPE_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
44	create	2026-01-15 12:00:00	20	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"20";s:4:"name";s:6:"Delete";s:4:"role";s:24:"ROLE_CONTACT_TYPE_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
45	create	2026-01-15 12:00:00	5	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:1:"5";s:4:"name";s:7:"Country";s:8:"isActive";s:3:"yes";}	Unknown
46	create	2026-01-15 12:00:00	21	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"21";s:4:"name";s:4:"List";s:4:"role";s:17:"ROLE_COUNTRY_LIST";s:8:"isActive";s:3:"yes";}	Unknown
47	create	2026-01-15 12:00:00	22	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"22";s:4:"name";s:6:"Create";s:4:"role";s:19:"ROLE_COUNTRY_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
48	create	2026-01-15 12:00:00	23	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"23";s:4:"name";s:4:"Show";s:4:"role";s:17:"ROLE_COUNTRY_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
49	create	2026-01-15 12:00:00	24	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"24";s:4:"name";s:6:"Update";s:4:"role";s:19:"ROLE_COUNTRY_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
50	create	2026-01-15 12:00:00	25	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"25";s:4:"name";s:6:"Delete";s:4:"role";s:19:"ROLE_COUNTRY_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
51	create	2026-01-15 12:00:00	6	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:1:"6";s:4:"name";s:8:"Document";s:8:"isActive";s:3:"yes";}	Unknown
52	create	2026-01-15 12:00:00	26	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"26";s:4:"name";s:4:"List";s:4:"role";s:18:"ROLE_DOCUMENT_LIST";s:8:"isActive";s:3:"yes";}	Unknown
53	create	2026-01-15 12:00:00	27	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"27";s:4:"name";s:6:"Create";s:4:"role";s:20:"ROLE_DOCUMENT_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
54	create	2026-01-15 12:00:00	28	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"28";s:4:"name";s:4:"Show";s:4:"role";s:18:"ROLE_DOCUMENT_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
55	create	2026-01-15 12:00:00	29	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"29";s:4:"name";s:6:"Update";s:4:"role";s:20:"ROLE_DOCUMENT_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
56	create	2026-01-15 12:00:00	30	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"30";s:4:"name";s:6:"Delete";s:4:"role";s:20:"ROLE_DOCUMENT_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
57	create	2026-01-15 12:00:00	7	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:1:"7";s:4:"name";s:5:"Label";s:8:"isActive";s:3:"yes";}	Unknown
58	create	2026-01-15 12:00:00	31	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"31";s:4:"name";s:4:"List";s:4:"role";s:15:"ROLE_LABEL_LIST";s:8:"isActive";s:3:"yes";}	Unknown
59	create	2026-01-15 12:00:00	32	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"32";s:4:"name";s:6:"Create";s:4:"role";s:17:"ROLE_LABEL_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
60	create	2026-01-15 12:00:00	33	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"33";s:4:"name";s:4:"Show";s:4:"role";s:15:"ROLE_LABEL_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
61	create	2026-01-15 12:00:00	34	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"34";s:4:"name";s:6:"Update";s:4:"role";s:17:"ROLE_LABEL_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
62	create	2026-01-15 12:00:00	35	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"35";s:4:"name";s:6:"Delete";s:4:"role";s:17:"ROLE_LABEL_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
63	create	2026-01-15 12:00:00	8	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:1:"8";s:4:"name";s:4:"File";s:8:"isActive";s:3:"yes";}	Unknown
64	create	2026-01-15 12:00:00	36	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"36";s:4:"name";s:4:"List";s:4:"role";s:14:"ROLE_FILE_LIST";s:8:"isActive";s:3:"yes";}	Unknown
65	create	2026-01-15 12:00:00	37	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"37";s:4:"name";s:6:"Create";s:4:"role";s:16:"ROLE_FILE_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
66	create	2026-01-15 12:00:00	38	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"38";s:4:"name";s:4:"Show";s:4:"role";s:14:"ROLE_FILE_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
67	create	2026-01-15 12:00:00	39	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"39";s:4:"name";s:6:"Update";s:4:"role";s:16:"ROLE_FILE_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
68	create	2026-01-15 12:00:00	40	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"40";s:4:"name";s:6:"Delete";s:4:"role";s:16:"ROLE_FILE_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
69	create	2026-01-15 12:00:00	41	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"41";s:4:"name";s:8:"Download";s:4:"role";s:18:"ROLE_FILE_DOWNLOAD";s:8:"isActive";s:3:"yes";}	Unknown
70	create	2026-01-15 12:00:00	9	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:1:"9";s:4:"name";s:5:"Group";s:8:"isActive";s:3:"yes";}	Unknown
71	create	2026-01-15 12:00:00	42	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"42";s:4:"name";s:4:"List";s:4:"role";s:15:"ROLE_GROUP_LIST";s:8:"isActive";s:3:"yes";}	Unknown
72	create	2026-01-15 12:00:00	43	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"43";s:4:"name";s:6:"Create";s:4:"role";s:17:"ROLE_GROUP_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
73	create	2026-01-15 12:00:00	44	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"44";s:4:"name";s:4:"Show";s:4:"role";s:15:"ROLE_GROUP_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
74	create	2026-01-15 12:00:00	45	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"45";s:4:"name";s:6:"Update";s:4:"role";s:17:"ROLE_GROUP_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
75	create	2026-01-15 12:00:00	46	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"46";s:4:"name";s:6:"Delete";s:4:"role";s:17:"ROLE_GROUP_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
76	create	2026-01-15 12:00:00	10	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:2:"10";s:4:"name";s:7:"History";s:8:"isActive";s:3:"yes";}	Unknown
77	create	2026-01-15 12:00:00	47	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"47";s:4:"name";s:4:"List";s:4:"role";s:17:"ROLE_HISTORY_LIST";s:8:"isActive";s:3:"yes";}	Unknown
78	create	2026-01-15 12:00:00	11	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:2:"11";s:4:"name";s:6:"Module";s:8:"isActive";s:3:"yes";}	Unknown
79	create	2026-01-15 12:00:00	48	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"48";s:4:"name";s:4:"List";s:4:"role";s:16:"ROLE_MODULE_LIST";s:8:"isActive";s:3:"yes";}	Unknown
80	create	2026-01-15 12:00:00	49	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"49";s:4:"name";s:6:"Create";s:4:"role";s:18:"ROLE_MODULE_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
81	create	2026-01-15 12:00:00	50	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"50";s:4:"name";s:4:"Show";s:4:"role";s:16:"ROLE_MODULE_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
82	create	2026-01-15 12:00:00	51	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"51";s:4:"name";s:6:"Update";s:4:"role";s:18:"ROLE_MODULE_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
83	create	2026-01-15 12:00:00	52	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"52";s:4:"name";s:6:"Delete";s:4:"role";s:18:"ROLE_MODULE_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
84	create	2026-01-15 12:00:00	12	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:2:"12";s:4:"name";s:7:"Project";s:8:"isActive";s:3:"yes";}	Unknown
85	create	2026-01-15 12:00:00	53	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"53";s:4:"name";s:4:"List";s:4:"role";s:17:"ROLE_PROJECT_LIST";s:8:"isActive";s:3:"yes";}	Unknown
86	create	2026-01-15 12:00:00	54	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"54";s:4:"name";s:6:"Create";s:4:"role";s:19:"ROLE_PROJECT_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
87	create	2026-01-15 12:00:00	55	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"55";s:4:"name";s:4:"Show";s:4:"role";s:17:"ROLE_PROJECT_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
88	create	2026-01-15 12:00:00	56	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"56";s:4:"name";s:6:"Update";s:4:"role";s:19:"ROLE_PROJECT_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
89	create	2026-01-15 12:00:00	57	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"57";s:4:"name";s:6:"Delete";s:4:"role";s:19:"ROLE_PROJECT_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
90	create	2026-01-15 12:00:00	13	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:2:"13";s:4:"name";s:14:"Project status";s:8:"isActive";s:3:"yes";}	Unknown
91	create	2026-01-15 12:00:00	58	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"58";s:4:"name";s:4:"List";s:4:"role";s:24:"ROLE_PROJECT_STATUS_LIST";s:8:"isActive";s:3:"yes";}	Unknown
92	create	2026-01-15 12:00:00	59	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"59";s:4:"name";s:6:"Create";s:4:"role";s:26:"ROLE_PROJECT_STATUS_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
93	create	2026-01-15 12:00:00	60	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"60";s:4:"name";s:4:"Show";s:4:"role";s:24:"ROLE_PROJECT_STATUS_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
94	create	2026-01-15 12:00:00	61	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"61";s:4:"name";s:6:"Update";s:4:"role";s:26:"ROLE_PROJECT_STATUS_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
95	create	2026-01-15 12:00:00	62	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"62";s:4:"name";s:6:"Delete";s:4:"role";s:26:"ROLE_PROJECT_STATUS_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
96	create	2026-01-15 12:00:00	14	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:2:"14";s:4:"name";s:12:"Project type";s:8:"isActive";s:3:"yes";}	Unknown
97	create	2026-01-15 12:00:00	63	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"63";s:4:"name";s:4:"List";s:4:"role";s:22:"ROLE_PROJECT_TYPE_LIST";s:8:"isActive";s:3:"yes";}	Unknown
98	create	2026-01-15 12:00:00	64	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"64";s:4:"name";s:6:"Create";s:4:"role";s:24:"ROLE_PROJECT_TYPE_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
99	create	2026-01-15 12:00:00	65	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"65";s:4:"name";s:4:"Show";s:4:"role";s:22:"ROLE_PROJECT_TYPE_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
100	create	2026-01-15 12:00:00	66	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"66";s:4:"name";s:6:"Update";s:4:"role";s:24:"ROLE_PROJECT_TYPE_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
101	create	2026-01-15 12:00:00	67	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"67";s:4:"name";s:6:"Delete";s:4:"role";s:24:"ROLE_PROJECT_TYPE_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
102	create	2026-01-15 12:00:00	15	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:2:"15";s:4:"name";s:4:"Role";s:8:"isActive";s:3:"yes";}	Unknown
103	create	2026-01-15 12:00:00	68	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"68";s:4:"name";s:4:"List";s:4:"role";s:14:"ROLE_ROLE_LIST";s:8:"isActive";s:3:"yes";}	Unknown
104	create	2026-01-15 12:00:00	69	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"69";s:4:"name";s:6:"Create";s:4:"role";s:16:"ROLE_ROLE_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
105	create	2026-01-15 12:00:00	70	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"70";s:4:"name";s:4:"Show";s:4:"role";s:14:"ROLE_ROLE_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
106	create	2026-01-15 12:00:00	71	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"71";s:4:"name";s:6:"Update";s:4:"role";s:16:"ROLE_ROLE_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
107	create	2026-01-15 12:00:00	72	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"72";s:4:"name";s:6:"Delete";s:4:"role";s:16:"ROLE_ROLE_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
108	create	2026-01-15 12:00:00	16	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:2:"16";s:4:"name";s:4:"Task";s:8:"isActive";s:3:"yes";}	Unknown
109	create	2026-01-15 12:00:00	73	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"73";s:4:"name";s:4:"List";s:4:"role";s:14:"ROLE_TASK_LIST";s:8:"isActive";s:3:"yes";}	Unknown
110	create	2026-01-15 12:00:00	74	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"74";s:4:"name";s:6:"Create";s:4:"role";s:16:"ROLE_TASK_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
111	create	2026-01-15 12:00:00	75	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"75";s:4:"name";s:4:"Show";s:4:"role";s:14:"ROLE_TASK_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
112	create	2026-01-15 12:00:00	76	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"76";s:4:"name";s:6:"Update";s:4:"role";s:16:"ROLE_TASK_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
113	create	2026-01-15 12:00:00	77	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"77";s:4:"name";s:6:"Delete";s:4:"role";s:16:"ROLE_TASK_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
114	create	2026-01-15 12:00:00	78	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"78";s:4:"name";s:8:"Deadline";s:4:"role";s:18:"ROLE_TASK_DEADLINE";s:8:"isActive";s:3:"yes";}	Unknown
115	create	2026-01-15 12:00:00	17	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:2:"17";s:4:"name";s:11:"Task status";s:8:"isActive";s:3:"yes";}	Unknown
116	create	2026-01-15 12:00:00	79	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"79";s:4:"name";s:4:"List";s:4:"role";s:21:"ROLE_TASK_STATUS_LIST";s:8:"isActive";s:3:"yes";}	Unknown
117	create	2026-01-15 12:00:00	80	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"80";s:4:"name";s:6:"Create";s:4:"role";s:23:"ROLE_TASK_STATUS_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
118	create	2026-01-15 12:00:00	81	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"81";s:4:"name";s:4:"Show";s:4:"role";s:21:"ROLE_TASK_STATUS_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
119	create	2026-01-15 12:00:00	82	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"82";s:4:"name";s:6:"Update";s:4:"role";s:23:"ROLE_TASK_STATUS_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
120	create	2026-01-15 12:00:00	83	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"83";s:4:"name";s:6:"Delete";s:4:"role";s:23:"ROLE_TASK_STATUS_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
121	create	2026-01-15 12:00:00	18	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:2:"18";s:4:"name";s:4:"User";s:8:"isActive";s:3:"yes";}	Unknown
122	create	2026-01-15 12:00:00	84	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"84";s:4:"name";s:4:"List";s:4:"role";s:14:"ROLE_USER_LIST";s:8:"isActive";s:3:"yes";}	Unknown
123	create	2026-01-15 12:00:00	85	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"85";s:4:"name";s:6:"Create";s:4:"role";s:16:"ROLE_USER_CREATE";s:8:"isActive";s:3:"yes";}	Unknown
124	create	2026-01-15 12:00:00	86	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"86";s:4:"name";s:4:"Show";s:4:"role";s:14:"ROLE_USER_SHOW";s:8:"isActive";s:3:"yes";}	Unknown
125	create	2026-01-15 12:00:00	87	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"87";s:4:"name";s:6:"Update";s:4:"role";s:16:"ROLE_USER_UPDATE";s:8:"isActive";s:3:"yes";}	Unknown
126	create	2026-01-15 12:00:00	88	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"88";s:4:"name";s:6:"Delete";s:4:"role";s:16:"ROLE_USER_DELETE";s:8:"isActive";s:3:"yes";}	Unknown
127	create	2026-01-15 12:00:00	89	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"89";s:4:"name";s:9:"Dashboard";s:4:"role";s:19:"ROLE_USER_DASHBOARD";s:8:"isActive";s:3:"yes";}	Unknown
128	create	2026-01-15 12:00:00	19	App\\Entity\\Module	1768478400	a:3:{s:2:"id";s:2:"19";s:4:"name";s:5:"Other";s:8:"isActive";s:3:"yes";}	Unknown
129	create	2026-01-15 12:00:00	90	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"90";s:4:"name";s:6:"Search";s:4:"role";s:17:"ROLE_OTHER_SEARCH";s:8:"isActive";s:3:"yes";}	Unknown
130	create	2026-01-15 12:00:00	91	App\\Entity\\Role	1768478400	a:4:{s:2:"id";s:2:"91";s:4:"name";s:8:"Calendar";s:4:"role";s:19:"ROLE_OTHER_CALENDAR";s:8:"isActive";s:3:"yes";}	Unknown
131	create	2026-01-15 12:00:00	1	App\\Entity\\Country	1768478400	a:3:{s:2:"id";s:1:"1";s:4:"name";s:13:"Liechtenstein";s:8:"isActive";s:3:"yes";}	Unknown
132	create	2026-01-15 12:00:00	2	App\\Entity\\Country	1768478400	a:3:{s:2:"id";s:1:"2";s:4:"name";s:8:"Mongolia";s:8:"isActive";s:3:"yes";}	Unknown
133	create	2026-01-15 12:00:00	3	App\\Entity\\Country	1768478400	a:3:{s:2:"id";s:1:"3";s:4:"name";s:7:"Mayotte";s:8:"isActive";s:3:"yes";}	Unknown
134	create	2026-01-15 12:00:00	4	App\\Entity\\Country	1768478400	a:3:{s:2:"id";s:1:"4";s:4:"name";s:10:"Kazakhstan";s:8:"isActive";s:3:"yes";}	Unknown
135	create	2026-01-15 12:00:00	5	App\\Entity\\Country	1768478400	a:3:{s:2:"id";s:1:"5";s:4:"name";s:6:"Kuwait";s:8:"isActive";s:3:"yes";}	Unknown
136	create	2026-01-15 12:00:01	1	App\\Entity\\Group	1768478401	a:4:{s:2:"id";s:1:"1";s:4:"name";s:4:"Demo";s:8:"isActive";s:3:"yes";s:5:"roles";s:1475:"List (ID: 1), Create (ID: 2), Show (ID: 3), Update (ID: 4), Delete (ID: 5), List (ID: 6), Create (ID: 7), Show (ID: 8), Update (ID: 9), Delete (ID: 10), List (ID: 11), Create (ID: 12), Show (ID: 13), Update (ID: 14), Delete (ID: 15), List (ID: 16), Create (ID: 17), Show (ID: 18), Update (ID: 19), Delete (ID: 20), List (ID: 21), Create (ID: 22), Show (ID: 23), Update (ID: 24), Delete (ID: 25), List (ID: 26), Create (ID: 27), Show (ID: 28), Update (ID: 29), Delete (ID: 30), List (ID: 31), Create (ID: 32), Show (ID: 33), Update (ID: 34), Delete (ID: 35), List (ID: 36), Create (ID: 37), Show (ID: 38), Update (ID: 39), Delete (ID: 40), Download (ID: 41), List (ID: 42), Create (ID: 43), Show (ID: 44), Update (ID: 45), Delete (ID: 46), List (ID: 47), List (ID: 48), Create (ID: 49), Show (ID: 50), Update (ID: 51), Delete (ID: 52), List (ID: 53), Create (ID: 54), Show (ID: 55), Update (ID: 56), Delete (ID: 57), List (ID: 58), Create (ID: 59), Show (ID: 60), Update (ID: 61), Delete (ID: 62), List (ID: 63), Create (ID: 64), Show (ID: 65), Update (ID: 66), Delete (ID: 67), List (ID: 68), Create (ID: 69), Show (ID: 70), Update (ID: 71), Delete (ID: 72), List (ID: 73), Create (ID: 74), Show (ID: 75), Update (ID: 76), Delete (ID: 77), Deadline (ID: 78), List (ID: 79), Create (ID: 80), Show (ID: 81), Update (ID: 82), Delete (ID: 83), List (ID: 84), Create (ID: 85), Show (ID: 86), Update (ID: 87), Delete (ID: 88), Dashboard (ID: 89), Search (ID: 90), Calendar (ID: 91)";}	Unknown
137	create	2026-01-15 12:00:01	1	App\\Entity\\User	1768478401	a:5:{s:2:"id";s:1:"1";s:4:"name";s:13:"London Renner";s:5:"email";s:4:"demo";s:8:"isActive";s:3:"yes";s:6:"groups";s:12:"Demo (ID: 1)";}	Unknown
138	create	2026-01-15 12:00:01	1	App\\Entity\\Client	1768478401	a:5:{s:2:"id";s:1:"1";s:4:"name";s:14:"Vivienne Jerde";s:11:"description";s:120:"Voluptates velit voluptate vel reprehenderit voluptates corporis. Aliquam mollitia quam distinctio voluptas tempore rem.";s:14:"tokenCreatedAt";s:19:"15-01-2026 12:00:01";s:8:"isActive";s:3:"yes";}	Unknown
139	create	2026-01-15 12:00:01	1	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:1:"1";s:5:"value";s:14:"(312) 617-9823";s:8:"isActive";s:3:"yes";}	Unknown
140	create	2026-01-15 12:00:01	2	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:1:"2";s:5:"value";s:17:"gerda23@gmail.com";s:8:"isActive";s:3:"yes";}	Unknown
141	create	2026-01-15 12:00:01	1	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:1:"1";s:4:"name";s:10:"Hope Pagac";s:8:"isActive";s:3:"yes";}	Unknown
142	create	2026-01-15 12:00:01	1	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:1:"1";s:4:"name";s:21:"Miracle Greenfelder V";s:8:"deadline";s:10:"29-01-2026";s:13:"timeEstimated";s:4:"1080";s:9:"timeSpent";s:4:"1020";s:8:"isActive";s:3:"yes";}	Unknown
143	create	2026-01-15 12:00:01	2	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:1:"2";s:4:"name";s:12:"Osvaldo Ward";s:8:"deadline";s:10:"15-01-2026";s:13:"timeEstimated";s:4:"1320";s:9:"timeSpent";s:3:"960";s:8:"isActive";s:3:"yes";}	Unknown
144	create	2026-01-15 12:00:01	3	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:1:"3";s:4:"name";s:11:"Newton Wolf";s:8:"deadline";s:10:"25-12-2025";s:13:"timeEstimated";s:4:"1680";s:9:"timeSpent";s:4:"1680";s:8:"isActive";s:3:"yes";}	Unknown
145	create	2026-01-15 12:00:01	1	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:1:"1";s:4:"name";s:5:"White";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Jamir O'Conner (ID: 12)";}	Unknown
146	create	2026-01-15 12:00:01	2	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:1:"2";s:4:"name";s:10:"PapayaWhip";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Breanne Tillman (ID: 3)";}	Unknown
147	create	2026-01-15 12:00:01	3	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:1:"3";s:4:"name";s:12:"MediumOrchid";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Jamir O'Conner (ID: 12)";}	Unknown
148	create	2026-01-15 12:00:01	2	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:1:"2";s:4:"name";s:13:"Mustafa Davis";s:8:"isActive";s:3:"yes";}	Unknown
149	create	2026-01-15 12:00:01	4	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:1:"4";s:4:"name";s:15:"Jaylon Gottlieb";s:8:"deadline";s:10:"15-01-2026";s:13:"timeEstimated";s:4:"1080";s:9:"timeSpent";s:4:"1680";s:8:"isActive";s:3:"yes";}	Unknown
150	create	2026-01-15 12:00:01	5	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:1:"5";s:4:"name";s:17:"Nick Jacobson DVM";s:8:"deadline";s:10:"25-12-2025";s:13:"timeEstimated";s:4:"1740";s:9:"timeSpent";s:4:"1620";s:8:"isActive";s:3:"yes";}	Unknown
151	create	2026-01-15 12:00:01	6	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:1:"6";s:4:"name";s:12:"Orrin Sawayn";s:8:"deadline";s:10:"20-01-2026";s:13:"timeEstimated";s:4:"1020";s:9:"timeSpent";s:4:"1560";s:8:"isActive";s:3:"yes";}	Unknown
152	create	2026-01-15 12:00:01	4	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:1:"4";s:4:"name";s:6:"Maroon";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Aaliyah Satterfield (ID: 4)";}	Unknown
153	create	2026-01-15 12:00:01	5	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:1:"5";s:4:"name";s:6:"Maroon";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Payton Bergnaum MD (ID: 11)";}	Unknown
154	create	2026-01-15 12:00:01	6	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:1:"6";s:4:"name";s:6:"Purple";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Dr. Julia Hamill MD (ID: 7)";}	Unknown
155	create	2026-01-15 12:00:01	3	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:1:"3";s:4:"name";s:14:"Delores Miller";s:8:"isActive";s:3:"yes";}	Unknown
156	create	2026-01-15 12:00:01	7	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:1:"7";s:4:"name";s:22:"Mrs. Lesly Connelly MD";s:8:"deadline";s:10:"04-02-2026";s:13:"timeEstimated";s:3:"960";s:9:"timeSpent";s:4:"1800";s:8:"isActive";s:3:"yes";}	Unknown
157	create	2026-01-15 12:00:01	8	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:1:"8";s:4:"name";s:23:"Miss Annalise Murray II";s:8:"deadline";s:10:"03-02-2026";s:13:"timeEstimated";s:4:"1140";s:9:"timeSpent";s:4:"1020";s:8:"isActive";s:3:"yes";}	Unknown
158	create	2026-01-15 12:00:01	9	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:1:"9";s:4:"name";s:15:"Megane Kshlerin";s:8:"deadline";s:10:"10-01-2026";s:13:"timeEstimated";s:4:"1680";s:9:"timeSpent";s:4:"1380";s:8:"isActive";s:3:"yes";}	Unknown
159	create	2026-01-15 12:00:01	7	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:1:"7";s:4:"name";s:9:"BurlyWood";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Freida Kuvalis (ID: 20)";}	Unknown
160	create	2026-01-15 12:00:01	8	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:1:"8";s:4:"name";s:4:"Navy";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Jamir O'Conner (ID: 12)";}	Unknown
161	create	2026-01-15 12:00:01	9	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:1:"9";s:4:"name";s:9:"SlateBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Lourdes Smitham (ID: 9)";}	Unknown
162	create	2026-01-15 12:00:01	2	App\\Entity\\Client	1768478401	a:5:{s:2:"id";s:1:"2";s:4:"name";s:16:"Timmothy Labadie";s:11:"description";s:93:"Possimus eaque totam voluptas veritatis. Nihil quidem aliquid consequuntur aut aut qui alias.";s:14:"tokenCreatedAt";s:19:"15-01-2026 12:00:01";s:8:"isActive";s:3:"yes";}	Unknown
163	create	2026-01-15 12:00:01	3	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:1:"3";s:5:"value";s:12:"+15517016613";s:8:"isActive";s:3:"yes";}	Unknown
164	create	2026-01-15 12:00:01	4	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:1:"4";s:5:"value";s:17:"velda87@yahoo.com";s:8:"isActive";s:3:"yes";}	Unknown
165	create	2026-01-15 12:00:01	4	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:1:"4";s:4:"name";s:22:"Prof. Colby Gislason I";s:8:"isActive";s:3:"yes";}	Unknown
166	create	2026-01-15 12:00:01	10	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"10";s:4:"name";s:15:"Wallace Ritchie";s:8:"deadline";s:10:"13-01-2026";s:13:"timeEstimated";s:4:"1560";s:9:"timeSpent";s:3:"960";s:8:"isActive";s:3:"yes";}	Unknown
167	create	2026-01-15 12:00:01	11	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"11";s:4:"name";s:15:"Mallory Krajcik";s:8:"deadline";s:10:"03-02-2026";s:13:"timeEstimated";s:4:"1440";s:9:"timeSpent";s:4:"1140";s:8:"isActive";s:3:"yes";}	Unknown
168	create	2026-01-15 12:00:01	12	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"12";s:4:"name";s:21:"Mr. Jeromy Herman DDS";s:8:"deadline";s:10:"23-01-2026";s:13:"timeEstimated";s:4:"1080";s:9:"timeSpent";s:4:"1560";s:8:"isActive";s:3:"yes";}	Unknown
169	create	2026-01-15 12:00:01	10	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"10";s:4:"name";s:11:"DarkMagenta";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
170	create	2026-01-15 12:00:01	11	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"11";s:4:"name";s:11:"SpringGreen";s:8:"isActive";s:3:"yes";s:5:"files";s:30:"Mr. Kelvin Runolfsson (ID: 14)";}	Unknown
171	create	2026-01-15 12:00:01	12	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"12";s:4:"name";s:9:"SlateGray";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Aaliyah Satterfield (ID: 4)";}	Unknown
172	create	2026-01-15 12:00:01	5	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:1:"5";s:4:"name";s:18:"Eldon Lindgren DVM";s:8:"isActive";s:3:"yes";}	Unknown
173	create	2026-01-15 12:00:01	13	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"13";s:4:"name";s:9:"Mia Hauck";s:8:"deadline";s:10:"02-02-2026";s:13:"timeEstimated";s:4:"1320";s:9:"timeSpent";s:4:"1200";s:8:"isActive";s:3:"yes";}	Unknown
174	create	2026-01-15 12:00:01	14	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"14";s:4:"name";s:23:"Miss Aliyah Volkman Sr.";s:8:"deadline";s:10:"15-01-2026";s:13:"timeEstimated";s:4:"1680";s:9:"timeSpent";s:4:"1680";s:8:"isActive";s:3:"yes";}	Unknown
175	create	2026-01-15 12:00:01	15	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"15";s:4:"name";s:20:"Dr. Gaylord Thompson";s:8:"deadline";s:10:"21-01-2026";s:13:"timeEstimated";s:4:"1380";s:9:"timeSpent";s:4:"1020";s:8:"isActive";s:3:"yes";}	Unknown
176	create	2026-01-15 12:00:01	13	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"13";s:4:"name";s:10:"DarkViolet";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Ms. Cordia Nienow (ID: 6)";}	Unknown
177	create	2026-01-15 12:00:01	14	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"14";s:4:"name";s:13:"PaleGoldenRod";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Keegan Leuschke (ID: 10)";}	Unknown
178	create	2026-01-15 12:00:01	15	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"15";s:4:"name";s:9:"SteelBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Callie Kreiger I (ID: 13)";}	Unknown
179	create	2026-01-15 12:00:01	6	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:1:"6";s:4:"name";s:20:"Dr. Rosanna Medhurst";s:8:"isActive";s:3:"yes";}	Unknown
180	create	2026-01-15 12:00:01	16	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"16";s:4:"name";s:11:"Stefan Auer";s:8:"deadline";s:10:"24-01-2026";s:13:"timeEstimated";s:4:"1440";s:9:"timeSpent";s:3:"960";s:8:"isActive";s:3:"yes";}	Unknown
181	create	2026-01-15 12:00:01	17	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"17";s:4:"name";s:13:"Marques Lesch";s:8:"deadline";s:10:"13-01-2026";s:13:"timeEstimated";s:4:"1680";s:9:"timeSpent";s:4:"1500";s:8:"isActive";s:3:"yes";}	Unknown
182	create	2026-01-15 12:00:01	18	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"18";s:4:"name";s:13:"Dr. Bud Swift";s:8:"deadline";s:10:"19-12-2025";s:13:"timeEstimated";s:4:"1200";s:9:"timeSpent";s:4:"1620";s:8:"isActive";s:3:"yes";}	Unknown
183	create	2026-01-15 12:00:01	16	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"16";s:4:"name";s:9:"DarkGreen";s:8:"isActive";s:3:"yes";s:5:"files";s:34:"Mrs. Imogene Bergstrom Jr. (ID: 2)";}	Unknown
184	create	2026-01-15 12:00:01	17	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"17";s:4:"name";s:8:"Moccasin";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Aaliyah Satterfield (ID: 4)";}	Unknown
185	create	2026-01-15 12:00:01	18	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"18";s:4:"name";s:9:"LightGray";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Lourdes Smitham (ID: 9)";}	Unknown
186	create	2026-01-15 12:00:01	3	App\\Entity\\Client	1768478401	a:5:{s:2:"id";s:1:"3";s:4:"name";s:15:"Elmore Luettgen";s:11:"description";s:73:"Quae et et necessitatibus qui sed. Sed itaque at inventore et voluptatem.";s:14:"tokenCreatedAt";s:19:"15-01-2026 12:00:01";s:8:"isActive";s:3:"yes";}	Unknown
187	create	2026-01-15 12:00:01	5	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:1:"5";s:5:"value";s:15:"+1-559-419-1285";s:8:"isActive";s:3:"yes";}	Unknown
188	create	2026-01-15 12:00:01	6	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:1:"6";s:5:"value";s:17:"cesar15@gmail.com";s:8:"isActive";s:3:"yes";}	Unknown
189	create	2026-01-15 12:00:01	7	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:1:"7";s:4:"name";s:15:"Dustin O'Conner";s:8:"isActive";s:3:"yes";}	Unknown
190	create	2026-01-15 12:00:01	19	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"19";s:4:"name";s:17:"Katelyn Frami Jr.";s:8:"deadline";s:10:"21-12-2025";s:13:"timeEstimated";s:4:"1680";s:9:"timeSpent";s:4:"1560";s:8:"isActive";s:3:"yes";}	Unknown
191	create	2026-01-15 12:00:01	20	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"20";s:4:"name";s:17:"Prof. Jaime Davis";s:8:"deadline";s:10:"17-01-2026";s:13:"timeEstimated";s:4:"1380";s:9:"timeSpent";s:4:"1740";s:8:"isActive";s:3:"yes";}	Unknown
192	create	2026-01-15 12:00:01	21	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"21";s:4:"name";s:17:"Fredrick Nitzsche";s:8:"deadline";s:10:"04-01-2026";s:13:"timeEstimated";s:3:"960";s:9:"timeSpent";s:4:"1080";s:8:"isActive";s:3:"yes";}	Unknown
193	create	2026-01-15 12:00:01	19	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"19";s:4:"name";s:4:"Navy";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
194	create	2026-01-15 12:00:01	20	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"20";s:4:"name";s:7:"DimGrey";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Elinor Lynch (ID: 17)";}	Unknown
195	create	2026-01-15 12:00:01	21	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"21";s:4:"name";s:9:"LawnGreen";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Keegan Leuschke (ID: 10)";}	Unknown
196	create	2026-01-15 12:00:01	8	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:1:"8";s:4:"name";s:22:"Alejandra Armstrong MD";s:8:"isActive";s:3:"yes";}	Unknown
197	create	2026-01-15 12:00:01	22	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"22";s:4:"name";s:16:"Dr. Oren Barrows";s:8:"deadline";s:10:"22-01-2026";s:13:"timeEstimated";s:4:"1320";s:9:"timeSpent";s:4:"1680";s:8:"isActive";s:3:"yes";}	Unknown
198	create	2026-01-15 12:00:01	23	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"23";s:4:"name";s:15:"Imelda Brekke I";s:8:"deadline";s:10:"02-01-2026";s:13:"timeEstimated";s:4:"1500";s:9:"timeSpent";s:4:"1620";s:8:"isActive";s:3:"yes";}	Unknown
199	create	2026-01-15 12:00:01	24	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"24";s:4:"name";s:13:"Hiram Kessler";s:8:"deadline";s:10:"04-02-2026";s:13:"timeEstimated";s:4:"1260";s:9:"timeSpent";s:4:"1080";s:8:"isActive";s:3:"yes";}	Unknown
200	create	2026-01-15 12:00:01	22	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"22";s:4:"name";s:20:"LightGoldenRodYellow";s:8:"isActive";s:3:"yes";s:5:"files";s:34:"Mrs. Imogene Bergstrom Jr. (ID: 2)";}	Unknown
201	create	2026-01-15 12:00:01	23	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"23";s:4:"name";s:12:"AntiqueWhite";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
202	create	2026-01-15 12:00:01	24	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"24";s:4:"name";s:9:"LightBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Jamir O'Conner (ID: 12)";}	Unknown
203	create	2026-01-15 12:00:01	9	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:1:"9";s:4:"name";s:18:"Travis Shields Sr.";s:8:"isActive";s:3:"yes";}	Unknown
204	create	2026-01-15 12:00:01	25	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"25";s:4:"name";s:17:"Dr. Dangelo Walsh";s:8:"deadline";s:10:"24-12-2025";s:13:"timeEstimated";s:4:"1500";s:9:"timeSpent";s:4:"1380";s:8:"isActive";s:3:"yes";}	Unknown
205	create	2026-01-15 12:00:01	26	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"26";s:4:"name";s:13:"Aubree Skiles";s:8:"deadline";s:10:"22-01-2026";s:13:"timeEstimated";s:4:"1500";s:9:"timeSpent";s:3:"900";s:8:"isActive";s:3:"yes";}	Unknown
206	create	2026-01-15 12:00:01	27	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"27";s:4:"name";s:17:"Ms. Gerda Yost MD";s:8:"deadline";s:10:"20-01-2026";s:13:"timeEstimated";s:3:"960";s:9:"timeSpent";s:4:"1440";s:8:"isActive";s:3:"yes";}	Unknown
207	create	2026-01-15 12:00:01	25	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"25";s:4:"name";s:13:"LavenderBlush";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Payton Bergnaum MD (ID: 11)";}	Unknown
208	create	2026-01-15 12:00:01	26	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"26";s:4:"name";s:9:"MistyRose";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
209	create	2026-01-15 12:00:01	27	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"27";s:4:"name";s:7:"Thistle";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
210	create	2026-01-15 12:00:01	4	App\\Entity\\Client	1768478401	a:5:{s:2:"id";s:1:"4";s:4:"name";s:17:"Annabel Greenholt";s:11:"description";s:133:"Dignissimos iusto earum minima dolorem. Sapiente harum est dolorum. Molestiae sed alias beatae quaerat. Et deleniti qui fugit minima.";s:14:"tokenCreatedAt";s:19:"15-01-2026 12:00:01";s:8:"isActive";s:3:"yes";}	Unknown
211	create	2026-01-15 12:00:01	7	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:1:"7";s:5:"value";s:12:"845.683.3009";s:8:"isActive";s:3:"yes";}	Unknown
212	create	2026-01-15 12:00:01	8	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:1:"8";s:5:"value";s:18:"eino53@koelpin.org";s:8:"isActive";s:3:"yes";}	Unknown
213	create	2026-01-15 12:00:01	10	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"10";s:4:"name";s:21:"Mrs. Freda Quitzon II";s:8:"isActive";s:3:"yes";}	Unknown
214	create	2026-01-15 12:00:01	28	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"28";s:4:"name";s:10:"Lera Walsh";s:8:"deadline";s:10:"02-02-2026";s:13:"timeEstimated";s:4:"1500";s:9:"timeSpent";s:4:"1260";s:8:"isActive";s:3:"yes";}	Unknown
215	create	2026-01-15 12:00:01	29	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"29";s:4:"name";s:15:"Albertha Jacobs";s:8:"deadline";s:10:"07-01-2026";s:13:"timeEstimated";s:3:"960";s:9:"timeSpent";s:4:"1380";s:8:"isActive";s:3:"yes";}	Unknown
216	create	2026-01-15 12:00:01	30	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"30";s:4:"name";s:13:"Reyna Hermann";s:8:"deadline";s:10:"08-02-2026";s:13:"timeEstimated";s:4:"1620";s:9:"timeSpent";s:4:"1440";s:8:"isActive";s:3:"yes";}	Unknown
217	create	2026-01-15 12:00:01	28	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"28";s:4:"name";s:6:"Orchid";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Janelle Windler (ID: 19)";}	Unknown
218	create	2026-01-15 12:00:01	29	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"29";s:4:"name";s:9:"IndianRed";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Aaliyah Satterfield (ID: 4)";}	Unknown
219	create	2026-01-15 12:00:01	30	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"30";s:4:"name";s:6:"Salmon";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Breanne Tillman (ID: 3)";}	Unknown
220	create	2026-01-15 12:00:01	11	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"11";s:4:"name";s:16:"Izabella Hackett";s:8:"isActive";s:3:"yes";}	Unknown
221	create	2026-01-15 12:00:01	31	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"31";s:4:"name";s:14:"Devyn Donnelly";s:8:"deadline";s:10:"29-01-2026";s:13:"timeEstimated";s:4:"1200";s:9:"timeSpent";s:3:"960";s:8:"isActive";s:3:"yes";}	Unknown
222	create	2026-01-15 12:00:01	32	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"32";s:4:"name";s:22:"Ms. Leonora Nicolas MD";s:8:"deadline";s:10:"20-12-2025";s:13:"timeEstimated";s:4:"1380";s:9:"timeSpent";s:4:"1500";s:8:"isActive";s:3:"yes";}	Unknown
223	create	2026-01-15 12:00:01	33	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"33";s:4:"name";s:17:"Dortha Walker III";s:8:"deadline";s:10:"09-02-2026";s:13:"timeEstimated";s:4:"1020";s:9:"timeSpent";s:4:"1440";s:8:"isActive";s:3:"yes";}	Unknown
224	create	2026-01-15 12:00:01	31	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"31";s:4:"name";s:15:"MediumSlateBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Jamir O'Conner (ID: 12)";}	Unknown
225	create	2026-01-15 12:00:01	32	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"32";s:4:"name";s:14:"BlanchedAlmond";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Freida Kuvalis (ID: 20)";}	Unknown
226	create	2026-01-15 12:00:01	33	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"33";s:4:"name";s:13:"PaleGoldenRod";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Caroline Miller (ID: 16)";}	Unknown
227	create	2026-01-15 12:00:01	12	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"12";s:4:"name";s:23:"Dr. Marcella Keeling II";s:8:"isActive";s:3:"yes";}	Unknown
228	create	2026-01-15 12:00:01	34	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"34";s:4:"name";s:10:"Ludie Auer";s:8:"deadline";s:10:"25-12-2025";s:13:"timeEstimated";s:4:"1680";s:9:"timeSpent";s:4:"1260";s:8:"isActive";s:3:"yes";}	Unknown
229	create	2026-01-15 12:00:01	35	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"35";s:4:"name";s:13:"Sarina Lehner";s:8:"deadline";s:10:"06-02-2026";s:13:"timeEstimated";s:4:"1200";s:9:"timeSpent";s:4:"1080";s:8:"isActive";s:3:"yes";}	Unknown
230	create	2026-01-15 12:00:01	36	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"36";s:4:"name";s:21:"Gregorio Schneider II";s:8:"deadline";s:10:"21-01-2026";s:13:"timeEstimated";s:4:"1620";s:9:"timeSpent";s:4:"1380";s:8:"isActive";s:3:"yes";}	Unknown
231	create	2026-01-15 12:00:01	34	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"34";s:4:"name";s:11:"DarkMagenta";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Lourdes Smitham (ID: 9)";}	Unknown
232	create	2026-01-15 12:00:01	35	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"35";s:4:"name";s:9:"MistyRose";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Janelle Windler (ID: 19)";}	Unknown
233	create	2026-01-15 12:00:01	36	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"36";s:4:"name";s:9:"GoldenRod";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Elinor Lynch (ID: 17)";}	Unknown
234	create	2026-01-15 12:00:01	5	App\\Entity\\Client	1768478401	a:5:{s:2:"id";s:1:"5";s:4:"name";s:14:"Jameson Hirthe";s:11:"description";s:98:"Labore aut vel aut dolor impedit expedita eius. Est qui vero qui beatae nam doloremque recusandae.";s:14:"tokenCreatedAt";s:19:"15-01-2026 12:00:01";s:8:"isActive";s:3:"yes";}	Unknown
235	create	2026-01-15 12:00:01	9	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:1:"9";s:5:"value";s:14:"1-971-629-2309";s:8:"isActive";s:3:"yes";}	Unknown
236	create	2026-01-15 12:00:01	10	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"10";s:5:"value";s:14:"wvon@gmail.com";s:8:"isActive";s:3:"yes";}	Unknown
237	create	2026-01-15 12:00:01	13	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"13";s:4:"name";s:10:"Lilly Moen";s:8:"isActive";s:3:"yes";}	Unknown
238	create	2026-01-15 12:00:01	37	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"37";s:4:"name";s:18:"Dr. Carmen Feil MD";s:8:"deadline";s:10:"29-01-2026";s:13:"timeEstimated";s:3:"900";s:9:"timeSpent";s:4:"1500";s:8:"isActive";s:3:"yes";}	Unknown
239	create	2026-01-15 12:00:01	38	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"38";s:4:"name";s:14:"Janessa Heaney";s:8:"deadline";s:10:"10-02-2026";s:13:"timeEstimated";s:4:"1440";s:9:"timeSpent";s:4:"1560";s:8:"isActive";s:3:"yes";}	Unknown
240	create	2026-01-15 12:00:01	39	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"39";s:4:"name";s:9:"Oda Fadel";s:8:"deadline";s:10:"09-02-2026";s:13:"timeEstimated";s:4:"1200";s:9:"timeSpent";s:4:"1260";s:8:"isActive";s:3:"yes";}	Unknown
241	create	2026-01-15 12:00:01	37	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"37";s:4:"name";s:4:"Blue";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Elinor Lynch (ID: 17)";}	Unknown
242	create	2026-01-15 12:00:01	38	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"38";s:4:"name";s:14:"DarkOliveGreen";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Ms. Cordia Nienow (ID: 6)";}	Unknown
243	create	2026-01-15 12:00:01	39	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"39";s:4:"name";s:8:"Moccasin";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
244	create	2026-01-15 12:00:01	14	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"14";s:4:"name";s:12:"Ollie Walter";s:8:"isActive";s:3:"yes";}	Unknown
245	create	2026-01-15 12:00:01	40	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"40";s:4:"name";s:19:"Cristopher Reichert";s:8:"deadline";s:10:"06-01-2026";s:13:"timeEstimated";s:4:"1800";s:9:"timeSpent";s:4:"1080";s:8:"isActive";s:3:"yes";}	Unknown
246	create	2026-01-15 12:00:01	41	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"41";s:4:"name";s:23:"Mrs. Yvonne Bartell DVM";s:8:"deadline";s:10:"14-01-2026";s:13:"timeEstimated";s:3:"900";s:9:"timeSpent";s:4:"1260";s:8:"isActive";s:3:"yes";}	Unknown
247	create	2026-01-15 12:00:01	42	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"42";s:4:"name";s:18:"Brittany VonRueden";s:8:"deadline";s:10:"22-01-2026";s:13:"timeEstimated";s:4:"1140";s:9:"timeSpent";s:4:"1800";s:8:"isActive";s:3:"yes";}	Unknown
248	create	2026-01-15 12:00:01	40	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"40";s:4:"name";s:9:"SlateBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Ms. Cordia Nienow (ID: 6)";}	Unknown
249	create	2026-01-15 12:00:01	41	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"41";s:4:"name";s:7:"DimGrey";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Elinor Lynch (ID: 17)";}	Unknown
250	create	2026-01-15 12:00:01	42	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"42";s:4:"name";s:13:"LavenderBlush";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Callie Kreiger I (ID: 13)";}	Unknown
251	create	2026-01-15 12:00:01	15	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"15";s:4:"name";s:16:"Dr. Peter Hickle";s:8:"isActive";s:3:"yes";}	Unknown
252	create	2026-01-15 12:00:01	43	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"43";s:4:"name";s:18:"Dr. Jesus Schinner";s:8:"deadline";s:10:"18-12-2025";s:13:"timeEstimated";s:4:"1020";s:9:"timeSpent";s:4:"1020";s:8:"isActive";s:3:"yes";}	Unknown
253	create	2026-01-15 12:00:01	44	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"44";s:4:"name";s:17:"Durward Ratke III";s:8:"deadline";s:10:"24-01-2026";s:13:"timeEstimated";s:4:"1560";s:9:"timeSpent";s:4:"1740";s:8:"isActive";s:3:"yes";}	Unknown
322	create	2026-01-15 12:00:01	69	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"69";s:4:"name";s:8:"Moccasin";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Callie Kreiger I (ID: 13)";}	Unknown
254	create	2026-01-15 12:00:01	45	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"45";s:4:"name";s:21:"Mr. Vladimir Funk Jr.";s:8:"deadline";s:10:"01-02-2026";s:13:"timeEstimated";s:4:"1020";s:9:"timeSpent";s:4:"1380";s:8:"isActive";s:3:"yes";}	Unknown
255	create	2026-01-15 12:00:01	43	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"43";s:4:"name";s:10:"DarkSalmon";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Jewel Rempel DVM (ID: 8)";}	Unknown
256	create	2026-01-15 12:00:01	44	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"44";s:4:"name";s:9:"Chocolate";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Ms. Cordia Nienow (ID: 6)";}	Unknown
257	create	2026-01-15 12:00:01	45	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"45";s:4:"name";s:10:"DarkOrchid";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Lourdes Smitham (ID: 9)";}	Unknown
258	create	2026-01-15 12:00:01	6	App\\Entity\\Client	1768478401	a:5:{s:2:"id";s:1:"6";s:4:"name";s:12:"Elliott Hahn";s:11:"description";s:197:"Et aut aut ex impedit. Sed dolor voluptatibus rem quis quae. Quaerat voluptate nisi aliquid quia eius fugiat. Ipsam consequatur minima quaerat vitae sit. Tempora doloribus tempora dolorem corporis.";s:14:"tokenCreatedAt";s:19:"15-01-2026 12:00:01";s:8:"isActive";s:3:"yes";}	Unknown
259	create	2026-01-15 12:00:01	11	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"11";s:5:"value";s:14:"(434) 252-8646";s:8:"isActive";s:3:"yes";}	Unknown
260	create	2026-01-15 12:00:01	12	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"12";s:5:"value";s:19:"rhiannon90@rowe.biz";s:8:"isActive";s:3:"yes";}	Unknown
261	create	2026-01-15 12:00:01	16	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"16";s:4:"name";s:10:"Hulda Kuhn";s:8:"isActive";s:3:"yes";}	Unknown
262	create	2026-01-15 12:00:01	46	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"46";s:4:"name";s:11:"Ezra Dooley";s:8:"deadline";s:10:"21-01-2026";s:13:"timeEstimated";s:4:"1020";s:9:"timeSpent";s:4:"1740";s:8:"isActive";s:3:"yes";}	Unknown
263	create	2026-01-15 12:00:01	47	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"47";s:4:"name";s:20:"Dr. Nicolette Wisoky";s:8:"deadline";s:10:"11-02-2026";s:13:"timeEstimated";s:4:"1020";s:9:"timeSpent";s:4:"1740";s:8:"isActive";s:3:"yes";}	Unknown
264	create	2026-01-15 12:00:01	48	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"48";s:4:"name";s:24:"Mrs. Evelyn Gleichner IV";s:8:"deadline";s:10:"06-02-2026";s:13:"timeEstimated";s:4:"1020";s:9:"timeSpent";s:4:"1080";s:8:"isActive";s:3:"yes";}	Unknown
265	create	2026-01-15 12:00:01	46	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"46";s:4:"name";s:6:"Silver";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Caroline Miller (ID: 16)";}	Unknown
266	create	2026-01-15 12:00:01	47	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"47";s:4:"name";s:9:"LightPink";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Ms. Cordia Nienow (ID: 6)";}	Unknown
267	create	2026-01-15 12:00:01	48	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"48";s:4:"name";s:9:"LawnGreen";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
268	create	2026-01-15 12:00:01	17	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"17";s:4:"name";s:12:"Preston Batz";s:8:"isActive";s:3:"yes";}	Unknown
269	create	2026-01-15 12:00:01	49	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"49";s:4:"name";s:15:"Gudrun Hartmann";s:8:"deadline";s:10:"08-01-2026";s:13:"timeEstimated";s:4:"1020";s:9:"timeSpent";s:4:"1380";s:8:"isActive";s:3:"yes";}	Unknown
270	create	2026-01-15 12:00:01	50	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"50";s:4:"name";s:15:"Audra Adams DDS";s:8:"deadline";s:10:"03-01-2026";s:13:"timeEstimated";s:4:"1320";s:9:"timeSpent";s:3:"900";s:8:"isActive";s:3:"yes";}	Unknown
271	create	2026-01-15 12:00:01	51	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"51";s:4:"name";s:11:"Nash Feil I";s:8:"deadline";s:10:"24-12-2025";s:13:"timeEstimated";s:4:"1560";s:9:"timeSpent";s:4:"1080";s:8:"isActive";s:3:"yes";}	Unknown
272	create	2026-01-15 12:00:01	49	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"49";s:4:"name";s:5:"Coral";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Ms. Cordia Nienow (ID: 6)";}	Unknown
273	create	2026-01-15 12:00:01	50	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"50";s:4:"name";s:10:"DarkOrchid";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
274	create	2026-01-15 12:00:01	51	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"51";s:4:"name";s:9:"LightBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Ezra Stoltenberg (ID: 18)";}	Unknown
275	create	2026-01-15 12:00:01	18	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"18";s:4:"name";s:13:"Brian Gerlach";s:8:"isActive";s:3:"yes";}	Unknown
276	create	2026-01-15 12:00:01	52	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"52";s:4:"name";s:21:"Mr. Terrence Schuster";s:8:"deadline";s:10:"21-12-2025";s:13:"timeEstimated";s:3:"900";s:9:"timeSpent";s:4:"1620";s:8:"isActive";s:3:"yes";}	Unknown
277	create	2026-01-15 12:00:01	53	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"53";s:4:"name";s:10:"Name Kling";s:8:"deadline";s:10:"28-12-2025";s:13:"timeEstimated";s:4:"1560";s:9:"timeSpent";s:4:"1140";s:8:"isActive";s:3:"yes";}	Unknown
278	create	2026-01-15 12:00:01	54	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"54";s:4:"name";s:13:"Elisha Ernser";s:8:"deadline";s:10:"17-12-2025";s:13:"timeEstimated";s:3:"960";s:9:"timeSpent";s:4:"1260";s:8:"isActive";s:3:"yes";}	Unknown
279	create	2026-01-15 12:00:01	52	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"52";s:4:"name";s:3:"Red";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Jewel Rempel DVM (ID: 8)";}	Unknown
280	create	2026-01-15 12:00:01	53	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"53";s:4:"name";s:10:"LightCoral";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Dr. Julia Hamill MD (ID: 7)";}	Unknown
281	create	2026-01-15 12:00:01	54	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"54";s:4:"name";s:9:"PaleGreen";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Callie Kreiger I (ID: 13)";}	Unknown
282	create	2026-01-15 12:00:01	7	App\\Entity\\Client	1768478401	a:5:{s:2:"id";s:1:"7";s:4:"name";s:15:"Marisol Schaden";s:11:"description";s:181:"Maxime sint recusandae quis omnis iste hic ipsam. In ipsum iusto ab qui mollitia ipsum et. Mollitia harum voluptate quod a tenetur cum possimus ipsum. Ex quis est unde aliquam quas.";s:14:"tokenCreatedAt";s:19:"15-01-2026 12:00:01";s:8:"isActive";s:3:"yes";}	Unknown
283	create	2026-01-15 12:00:01	13	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"13";s:5:"value";s:15:"+1-425-679-7465";s:8:"isActive";s:3:"yes";}	Unknown
284	create	2026-01-15 12:00:01	14	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"14";s:5:"value";s:25:"arianna.dickens@smith.com";s:8:"isActive";s:3:"yes";}	Unknown
285	create	2026-01-15 12:00:01	19	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"19";s:4:"name";s:16:"Marcelle Windler";s:8:"isActive";s:3:"yes";}	Unknown
286	create	2026-01-15 12:00:01	55	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"55";s:4:"name";s:19:"Horacio DuBuque Sr.";s:8:"deadline";s:10:"21-12-2025";s:13:"timeEstimated";s:4:"1560";s:9:"timeSpent";s:4:"1800";s:8:"isActive";s:3:"yes";}	Unknown
287	create	2026-01-15 12:00:01	56	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"56";s:4:"name";s:12:"Arnold Marks";s:8:"deadline";s:10:"31-12-2025";s:13:"timeEstimated";s:3:"900";s:9:"timeSpent";s:4:"1740";s:8:"isActive";s:3:"yes";}	Unknown
288	create	2026-01-15 12:00:01	57	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"57";s:4:"name";s:19:"Dr. Hilton Haley MD";s:8:"deadline";s:10:"23-12-2025";s:13:"timeEstimated";s:4:"1500";s:9:"timeSpent";s:4:"1380";s:8:"isActive";s:3:"yes";}	Unknown
289	create	2026-01-15 12:00:01	55	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"55";s:4:"name";s:11:"GreenYellow";s:8:"isActive";s:3:"yes";s:5:"files";s:34:"Mrs. Imogene Bergstrom Jr. (ID: 2)";}	Unknown
290	create	2026-01-15 12:00:01	56	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"56";s:4:"name";s:6:"Violet";s:8:"isActive";s:3:"yes";s:5:"files";s:30:"Mr. Kelvin Runolfsson (ID: 14)";}	Unknown
291	create	2026-01-15 12:00:01	57	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"57";s:4:"name";s:4:"Gray";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Janelle Windler (ID: 19)";}	Unknown
292	create	2026-01-15 12:00:01	20	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"20";s:4:"name";s:23:"Ms. Estefania Haley Sr.";s:8:"isActive";s:3:"yes";}	Unknown
293	create	2026-01-15 12:00:01	58	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"58";s:4:"name";s:15:"Moshe Gulgowski";s:8:"deadline";s:10:"05-01-2026";s:13:"timeEstimated";s:3:"900";s:9:"timeSpent";s:4:"1500";s:8:"isActive";s:3:"yes";}	Unknown
294	create	2026-01-15 12:00:01	59	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"59";s:4:"name";s:22:"Prof. Kaley Rutherford";s:8:"deadline";s:10:"23-01-2026";s:13:"timeEstimated";s:4:"1140";s:9:"timeSpent";s:4:"1800";s:8:"isActive";s:3:"yes";}	Unknown
295	create	2026-01-15 12:00:01	60	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"60";s:4:"name";s:15:"Ms. Leora Morar";s:8:"deadline";s:10:"04-01-2026";s:13:"timeEstimated";s:4:"1380";s:9:"timeSpent";s:3:"900";s:8:"isActive";s:3:"yes";}	Unknown
296	create	2026-01-15 12:00:01	58	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"58";s:4:"name";s:7:"SkyBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Callie Kreiger I (ID: 13)";}	Unknown
297	create	2026-01-15 12:00:01	59	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"59";s:4:"name";s:11:"SaddleBrown";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
298	create	2026-01-15 12:00:01	60	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"60";s:4:"name";s:9:"SteelBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:22:"Dedrick Littel (ID: 5)";}	Unknown
299	create	2026-01-15 12:00:01	21	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"21";s:4:"name";s:13:"Melyssa Stamm";s:8:"isActive";s:3:"yes";}	Unknown
300	create	2026-01-15 12:00:01	61	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"61";s:4:"name";s:15:"Sheridan Harber";s:8:"deadline";s:10:"12-02-2026";s:13:"timeEstimated";s:4:"1620";s:9:"timeSpent";s:4:"1080";s:8:"isActive";s:3:"yes";}	Unknown
301	create	2026-01-15 12:00:01	62	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"62";s:4:"name";s:12:"Orval Maggio";s:8:"deadline";s:10:"03-02-2026";s:13:"timeEstimated";s:4:"1800";s:9:"timeSpent";s:4:"1140";s:8:"isActive";s:3:"yes";}	Unknown
302	create	2026-01-15 12:00:01	63	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"63";s:4:"name";s:18:"Jennifer Gaylord V";s:8:"deadline";s:10:"03-02-2026";s:13:"timeEstimated";s:4:"1200";s:9:"timeSpent";s:4:"1320";s:8:"isActive";s:3:"yes";}	Unknown
303	create	2026-01-15 12:00:01	61	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"61";s:4:"name";s:8:"HoneyDew";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Callie Kreiger I (ID: 13)";}	Unknown
304	create	2026-01-15 12:00:01	62	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"62";s:4:"name";s:13:"DarkSlateGray";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Aaliyah Satterfield (ID: 4)";}	Unknown
305	create	2026-01-15 12:00:01	63	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"63";s:4:"name";s:13:"DarkGoldenRod";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Callie Kreiger I (ID: 13)";}	Unknown
306	create	2026-01-15 12:00:01	8	App\\Entity\\Client	1768478401	a:5:{s:2:"id";s:1:"8";s:4:"name";s:13:"D'angelo Lowe";s:11:"description";s:174:"Facere error ratione illo eos. Quia aut nemo aut. Porro repellat cupiditate ipsum. Aspernatur velit ut neque perferendis sint. Tempora sint quae sapiente nobis est molestiae.";s:14:"tokenCreatedAt";s:19:"15-01-2026 12:00:01";s:8:"isActive";s:3:"yes";}	Unknown
307	create	2026-01-15 12:00:01	15	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"15";s:5:"value";s:15:"+1.820.384.1015";s:8:"isActive";s:3:"yes";}	Unknown
308	create	2026-01-15 12:00:01	16	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"16";s:5:"value";s:25:"lowe.abigail@collins.info";s:8:"isActive";s:3:"yes";}	Unknown
309	create	2026-01-15 12:00:01	22	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"22";s:4:"name";s:18:"Vivienne Collins V";s:8:"isActive";s:3:"yes";}	Unknown
310	create	2026-01-15 12:00:01	64	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"64";s:4:"name";s:22:"Prof. Madalyn Nader MD";s:8:"deadline";s:10:"22-12-2025";s:13:"timeEstimated";s:4:"1320";s:9:"timeSpent";s:4:"1080";s:8:"isActive";s:3:"yes";}	Unknown
311	create	2026-01-15 12:00:01	65	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"65";s:4:"name";s:21:"Dr. Diego Dietrich IV";s:8:"deadline";s:10:"22-12-2025";s:13:"timeEstimated";s:4:"1320";s:9:"timeSpent";s:4:"1020";s:8:"isActive";s:3:"yes";}	Unknown
312	create	2026-01-15 12:00:01	66	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"66";s:4:"name";s:14:"Liza Ankunding";s:8:"deadline";s:10:"20-01-2026";s:13:"timeEstimated";s:4:"1800";s:9:"timeSpent";s:3:"960";s:8:"isActive";s:3:"yes";}	Unknown
313	create	2026-01-15 12:00:01	64	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"64";s:4:"name";s:4:"Plum";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Ezra Stoltenberg (ID: 18)";}	Unknown
314	create	2026-01-15 12:00:01	65	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"65";s:4:"name";s:6:"Yellow";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Janelle Windler (ID: 19)";}	Unknown
315	create	2026-01-15 12:00:01	66	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"66";s:4:"name";s:10:"DodgerBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
316	create	2026-01-15 12:00:01	23	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"23";s:4:"name";s:11:"Susan Hills";s:8:"isActive";s:3:"yes";}	Unknown
317	create	2026-01-15 12:00:01	67	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"67";s:4:"name";s:14:"Shaniya Marvin";s:8:"deadline";s:10:"29-12-2025";s:13:"timeEstimated";s:3:"900";s:9:"timeSpent";s:4:"1560";s:8:"isActive";s:3:"yes";}	Unknown
318	create	2026-01-15 12:00:01	68	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"68";s:4:"name";s:15:"Mr. Keith Jones";s:8:"deadline";s:10:"25-01-2026";s:13:"timeEstimated";s:4:"1260";s:9:"timeSpent";s:4:"1020";s:8:"isActive";s:3:"yes";}	Unknown
319	create	2026-01-15 12:00:01	69	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"69";s:4:"name";s:14:"Ahmad Mosciski";s:8:"deadline";s:10:"19-01-2026";s:13:"timeEstimated";s:4:"1140";s:9:"timeSpent";s:4:"1620";s:8:"isActive";s:3:"yes";}	Unknown
320	create	2026-01-15 12:00:01	67	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"67";s:4:"name";s:5:"Green";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Elinor Lynch (ID: 17)";}	Unknown
321	create	2026-01-15 12:00:01	68	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"68";s:4:"name";s:5:"Ivory";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Janelle Windler (ID: 19)";}	Unknown
323	create	2026-01-15 12:00:01	24	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"24";s:4:"name";s:18:"Anthony Nicolas II";s:8:"isActive";s:3:"yes";}	Unknown
324	create	2026-01-15 12:00:01	70	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"70";s:4:"name";s:23:"Ms. Rebeka Bashirian IV";s:8:"deadline";s:10:"14-01-2026";s:13:"timeEstimated";s:4:"1260";s:9:"timeSpent";s:3:"900";s:8:"isActive";s:3:"yes";}	Unknown
325	create	2026-01-15 12:00:01	71	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"71";s:4:"name";s:13:"Karl Leuschke";s:8:"deadline";s:10:"31-12-2025";s:13:"timeEstimated";s:4:"1680";s:9:"timeSpent";s:4:"1320";s:8:"isActive";s:3:"yes";}	Unknown
326	create	2026-01-15 12:00:01	72	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"72";s:4:"name";s:12:"Devante Metz";s:8:"deadline";s:10:"08-02-2026";s:13:"timeEstimated";s:4:"1500";s:9:"timeSpent";s:3:"900";s:8:"isActive";s:3:"yes";}	Unknown
327	create	2026-01-15 12:00:01	70	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"70";s:4:"name";s:9:"LightPink";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Callie Kreiger I (ID: 13)";}	Unknown
328	create	2026-01-15 12:00:01	71	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"71";s:4:"name";s:10:"DarkOrchid";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Elinor Lynch (ID: 17)";}	Unknown
329	create	2026-01-15 12:00:01	72	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"72";s:4:"name";s:10:"PapayaWhip";s:8:"isActive";s:3:"yes";s:5:"files";s:25:"Ms. Cordia Nienow (ID: 6)";}	Unknown
330	create	2026-01-15 12:00:01	9	App\\Entity\\Client	1768478401	a:5:{s:2:"id";s:1:"9";s:4:"name";s:12:"Shanie Nolan";s:11:"description";s:179:"Sit distinctio aut itaque voluptatibus quasi. Quos et eum rerum. Odio dolorem rerum enim dolorem nam eum facere. Quibusdam tempore ut laborum omnis facilis quia sapiente incidunt.";s:14:"tokenCreatedAt";s:19:"15-01-2026 12:00:01";s:8:"isActive";s:3:"yes";}	Unknown
331	create	2026-01-15 12:00:01	17	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"17";s:5:"value";s:14:"1-913-990-2227";s:8:"isActive";s:3:"yes";}	Unknown
332	create	2026-01-15 12:00:01	18	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"18";s:5:"value";s:21:"kallie.okon@gmail.com";s:8:"isActive";s:3:"yes";}	Unknown
333	create	2026-01-15 12:00:01	25	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"25";s:4:"name";s:11:"Freda Hyatt";s:8:"isActive";s:3:"yes";}	Unknown
334	create	2026-01-15 12:00:01	73	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"73";s:4:"name";s:12:"Davion Moore";s:8:"deadline";s:10:"07-01-2026";s:13:"timeEstimated";s:4:"1260";s:9:"timeSpent";s:4:"1500";s:8:"isActive";s:3:"yes";}	Unknown
335	create	2026-01-15 12:00:01	74	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"74";s:4:"name";s:13:"Jannie Kirlin";s:8:"deadline";s:10:"06-01-2026";s:13:"timeEstimated";s:3:"960";s:9:"timeSpent";s:4:"1020";s:8:"isActive";s:3:"yes";}	Unknown
336	create	2026-01-15 12:00:01	75	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"75";s:4:"name";s:18:"Dr. Keegan Rowe II";s:8:"deadline";s:10:"01-02-2026";s:13:"timeEstimated";s:4:"1800";s:9:"timeSpent";s:4:"1200";s:8:"isActive";s:3:"yes";}	Unknown
337	create	2026-01-15 12:00:01	73	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"73";s:4:"name";s:5:"Azure";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Jamir O'Conner (ID: 12)";}	Unknown
338	create	2026-01-15 12:00:01	74	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"74";s:4:"name";s:6:"Yellow";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Elinor Lynch (ID: 17)";}	Unknown
339	create	2026-01-15 12:00:01	75	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"75";s:4:"name";s:4:"Navy";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Freida Kuvalis (ID: 20)";}	Unknown
340	create	2026-01-15 12:00:01	26	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"26";s:4:"name";s:19:"Mr. Edwardo McClure";s:8:"isActive";s:3:"yes";}	Unknown
341	create	2026-01-15 12:00:01	76	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"76";s:4:"name";s:19:"Granville Bayer Sr.";s:8:"deadline";s:10:"29-01-2026";s:13:"timeEstimated";s:4:"1500";s:9:"timeSpent";s:4:"1680";s:8:"isActive";s:3:"yes";}	Unknown
342	create	2026-01-15 12:00:01	77	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"77";s:4:"name";s:24:"Prof. Randy Jaskolski MD";s:8:"deadline";s:10:"05-02-2026";s:13:"timeEstimated";s:4:"1740";s:9:"timeSpent";s:4:"1260";s:8:"isActive";s:3:"yes";}	Unknown
343	create	2026-01-15 12:00:01	78	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"78";s:4:"name";s:20:"Mitchell Monahan Sr.";s:8:"deadline";s:10:"19-01-2026";s:13:"timeEstimated";s:4:"1440";s:9:"timeSpent";s:4:"1620";s:8:"isActive";s:3:"yes";}	Unknown
344	create	2026-01-15 12:00:01	76	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"76";s:4:"name";s:10:"DarkSalmon";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Dr. Julia Hamill MD (ID: 7)";}	Unknown
345	create	2026-01-15 12:00:01	77	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"77";s:4:"name";s:7:"Crimson";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Freida Kuvalis (ID: 20)";}	Unknown
346	create	2026-01-15 12:00:01	78	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"78";s:4:"name";s:8:"HoneyDew";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Caroline Miller (ID: 16)";}	Unknown
347	create	2026-01-15 12:00:01	27	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"27";s:4:"name";s:13:"Lenna Sanford";s:8:"isActive";s:3:"yes";}	Unknown
348	create	2026-01-15 12:00:01	79	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"79";s:4:"name";s:22:"Dr. Cecelia D'Amore MD";s:8:"deadline";s:10:"05-02-2026";s:13:"timeEstimated";s:4:"1680";s:9:"timeSpent";s:4:"1140";s:8:"isActive";s:3:"yes";}	Unknown
349	create	2026-01-15 12:00:01	80	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"80";s:4:"name";s:8:"Colt Rau";s:8:"deadline";s:10:"19-01-2026";s:13:"timeEstimated";s:3:"960";s:9:"timeSpent";s:4:"1440";s:8:"isActive";s:3:"yes";}	Unknown
350	create	2026-01-15 12:00:01	81	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"81";s:4:"name";s:17:"Laury Osinski Sr.";s:8:"deadline";s:10:"21-01-2026";s:13:"timeEstimated";s:4:"1020";s:9:"timeSpent";s:3:"900";s:8:"isActive";s:3:"yes";}	Unknown
351	create	2026-01-15 12:00:01	79	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"79";s:4:"name";s:6:"Purple";s:8:"isActive";s:3:"yes";s:5:"files";s:27:"Payton Bergnaum MD (ID: 11)";}	Unknown
352	create	2026-01-15 12:00:01	80	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"80";s:4:"name";s:9:"Chocolate";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Lourdes Smitham (ID: 9)";}	Unknown
353	create	2026-01-15 12:00:01	81	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"81";s:4:"name";s:10:"PowderBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
354	create	2026-01-15 12:00:01	10	App\\Entity\\Client	1768478401	a:5:{s:2:"id";s:2:"10";s:4:"name";s:12:"Anabel Lakin";s:11:"description";s:106:"Accusantium non sed quo fugit mollitia. Quis iure enim ut sequi. Necessitatibus nobis sed quo vel facilis.";s:14:"tokenCreatedAt";s:19:"15-01-2026 12:00:01";s:8:"isActive";s:3:"yes";}	Unknown
355	create	2026-01-15 12:00:01	19	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"19";s:5:"value";s:15:"+1-513-540-9843";s:8:"isActive";s:3:"yes";}	Unknown
356	create	2026-01-15 12:00:01	20	App\\Entity\\Contact	1768478401	a:3:{s:2:"id";s:2:"20";s:5:"value";s:27:"marjory.harber@homenick.com";s:8:"isActive";s:3:"yes";}	Unknown
357	create	2026-01-15 12:00:01	28	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"28";s:4:"name";s:19:"Prof. Dorian Waters";s:8:"isActive";s:3:"yes";}	Unknown
358	create	2026-01-15 12:00:01	82	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"82";s:4:"name";s:13:"Avery Carroll";s:8:"deadline";s:10:"23-12-2025";s:13:"timeEstimated";s:4:"1320";s:9:"timeSpent";s:3:"960";s:8:"isActive";s:3:"yes";}	Unknown
359	create	2026-01-15 12:00:01	83	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"83";s:4:"name";s:16:"Mariah Rosenbaum";s:8:"deadline";s:10:"29-12-2025";s:13:"timeEstimated";s:4:"1020";s:9:"timeSpent";s:4:"1200";s:8:"isActive";s:3:"yes";}	Unknown
360	create	2026-01-15 12:00:01	84	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"84";s:4:"name";s:11:"Caleb Bauch";s:8:"deadline";s:10:"04-02-2026";s:13:"timeEstimated";s:4:"1560";s:9:"timeSpent";s:4:"1140";s:8:"isActive";s:3:"yes";}	Unknown
361	create	2026-01-15 12:00:01	82	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"82";s:4:"name";s:5:"Brown";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Caroline Miller (ID: 16)";}	Unknown
362	create	2026-01-15 12:00:01	83	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"83";s:4:"name";s:9:"RoyalBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Cyril Ritchie (ID: 1)";}	Unknown
363	create	2026-01-15 12:00:01	84	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"84";s:4:"name";s:12:"LemonChiffon";s:8:"isActive";s:3:"yes";s:5:"files";s:22:"Dedrick Littel (ID: 5)";}	Unknown
364	create	2026-01-15 12:00:01	29	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"29";s:4:"name";s:17:"Garry Carroll Sr.";s:8:"isActive";s:3:"yes";}	Unknown
365	create	2026-01-15 12:00:01	85	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"85";s:4:"name";s:13:"Tomas D'Amore";s:8:"deadline";s:10:"19-01-2026";s:13:"timeEstimated";s:4:"1620";s:9:"timeSpent";s:4:"1440";s:8:"isActive";s:3:"yes";}	Unknown
366	create	2026-01-15 12:00:01	86	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"86";s:4:"name";s:12:"Price Hammes";s:8:"deadline";s:10:"17-01-2026";s:13:"timeEstimated";s:4:"1620";s:9:"timeSpent";s:4:"1380";s:8:"isActive";s:3:"yes";}	Unknown
367	create	2026-01-15 12:00:01	87	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"87";s:4:"name";s:18:"Armand Oberbrunner";s:8:"deadline";s:10:"16-12-2025";s:13:"timeEstimated";s:4:"1800";s:9:"timeSpent";s:4:"1440";s:8:"isActive";s:3:"yes";}	Unknown
368	create	2026-01-15 12:00:01	85	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"85";s:4:"name";s:10:"DarkOrchid";s:8:"isActive";s:3:"yes";s:5:"files";s:21:"Elinor Lynch (ID: 17)";}	Unknown
369	create	2026-01-15 12:00:01	86	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"86";s:4:"name";s:10:"SandyBrown";s:8:"isActive";s:3:"yes";s:5:"files";s:23:"Breanne Tillman (ID: 3)";}	Unknown
370	create	2026-01-15 12:00:01	87	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"87";s:4:"name";s:12:"MediumPurple";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Jewel Rempel DVM (ID: 8)";}	Unknown
371	create	2026-01-15 12:00:01	30	App\\Entity\\Project	1768478401	a:3:{s:2:"id";s:2:"30";s:4:"name";s:14:"Baylee Carroll";s:8:"isActive";s:3:"yes";}	Unknown
372	create	2026-01-15 12:00:01	88	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"88";s:4:"name";s:11:"Mossie Cole";s:8:"deadline";s:10:"27-01-2026";s:13:"timeEstimated";s:3:"900";s:9:"timeSpent";s:4:"1200";s:8:"isActive";s:3:"yes";}	Unknown
373	create	2026-01-15 12:00:01	89	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"89";s:4:"name";s:15:"Giovanny Klocko";s:8:"deadline";s:10:"16-12-2025";s:13:"timeEstimated";s:3:"900";s:9:"timeSpent";s:4:"1080";s:8:"isActive";s:3:"yes";}	Unknown
374	create	2026-01-15 12:00:01	90	App\\Entity\\Task	1768478401	a:6:{s:2:"id";s:2:"90";s:4:"name";s:13:"Dwight Conroy";s:8:"deadline";s:10:"23-01-2026";s:13:"timeEstimated";s:3:"960";s:9:"timeSpent";s:3:"900";s:8:"isActive";s:3:"yes";}	Unknown
375	create	2026-01-15 12:00:01	88	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"88";s:4:"name";s:9:"PaleGreen";s:8:"isActive";s:3:"yes";s:5:"files";s:34:"Mrs. Imogene Bergstrom Jr. (ID: 2)";}	Unknown
376	create	2026-01-15 12:00:01	89	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"89";s:4:"name";s:13:"PaleGoldenRod";s:8:"isActive";s:3:"yes";s:5:"files";s:30:"Mr. Kelvin Runolfsson (ID: 14)";}	Unknown
377	create	2026-01-15 12:00:01	90	App\\Entity\\Document	1768478401	a:4:{s:2:"id";s:2:"90";s:4:"name";s:8:"DarkBlue";s:8:"isActive";s:3:"yes";s:5:"files";s:24:"Caroline Miller (ID: 16)";}	Unknown
378	create	2026-01-15 12:00:01	1	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:1:"1";s:4:"city";s:10:"West Ricky";s:6:"region";s:44:"42575 Powlowski Gardens\nCroninview, CT 47542";s:8:"district";s:59:"24051 Carlee Junction Apt. 380\nNew Dominique, DC 02029-7104";s:8:"postCode";s:5:"39472";s:6:"street";s:28:"779 Bernhard Haven Suite 660";s:8:"building";s:3:"140";s:9:"apartment";s:3:"101";s:7:"comment";s:13:"Kaci Eichmann";s:8:"isActive";s:3:"yes";}	Unknown
379	create	2026-01-15 12:00:01	2	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:1:"2";s:4:"city";s:15:"Hartmannchester";s:6:"region";s:59:"2652 Wunsch Junction Suite 244\nLake Alphonso, NC 48871-1795";s:8:"district";s:48:"335 Alfredo Mountain\nMarquesburgh, CA 75974-0618";s:8:"postCode";s:5:"66298";s:6:"street";s:28:"7454 Lueilwitz Keys Apt. 197";s:8:"building";s:1:"1";s:9:"apartment";s:2:"68";s:7:"comment";s:15:"Dr. Owen Schumm";s:8:"isActive";s:3:"yes";}	Unknown
380	create	2026-01-15 12:00:01	3	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:1:"3";s:4:"city";s:10:"Sophiastad";s:6:"region";s:50:"25596 Lakin Port Apt. 508\nAniyahton, WA 14977-7533";s:8:"district";s:42:"470 Grady Ramp\nAracelishire, ME 20566-9503";s:8:"postCode";s:10:"99192-3992";s:6:"street";s:26:"296 August Lodge Suite 415";s:8:"building";s:3:"179";s:9:"apartment";s:2:"65";s:7:"comment";s:15:"Trudie Gislason";s:8:"isActive";s:3:"yes";}	Unknown
381	create	2026-01-15 12:00:01	4	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:1:"4";s:4:"city";s:10:"Kristystad";s:6:"region";s:48:"4043 Susie Square Suite 058\nDarrinview, LA 45395";s:8:"district";s:43:"27885 O'Keefe Flats\nRodriguezside, WA 65997";s:8:"postCode";s:5:"39686";s:6:"street";s:27:"90382 Kelsie Ferry Apt. 140";s:8:"building";s:3:"150";s:9:"apartment";s:1:"3";s:7:"comment";s:20:"Ms. Retha Steuber MD";s:8:"isActive";s:3:"yes";}	Unknown
382	create	2026-01-15 12:00:01	5	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:1:"5";s:4:"city";s:10:"North Rose";s:6:"region";s:46:"30560 Keira Hills\nLake Markport, FL 19803-2987";s:8:"district";s:44:"9675 Bradtke Streets\nKirkport, WI 88356-4557";s:8:"postCode";s:10:"25592-6024";s:6:"street";s:27:"72508 Cara Tunnel Suite 365";s:8:"building";s:3:"184";s:9:"apartment";s:3:"168";s:7:"comment";s:13:"Kaci Homenick";s:8:"isActive";s:3:"yes";}	Unknown
383	create	2026-01-15 12:00:01	6	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:1:"6";s:4:"city";s:8:"Eulafort";s:6:"region";s:52:"69502 Steuber Corner Suite 261\nImogenefort, MS 01770";s:8:"district";s:53:"9079 Hayes Keys Suite 253\nSouth Hestermouth, AZ 61646";s:8:"postCode";s:5:"53339";s:6:"street";s:28:"17212 Rempel Burgs Suite 197";s:8:"building";s:2:"19";s:9:"apartment";s:2:"97";s:7:"comment";s:14:"Chaya Shanahan";s:8:"isActive";s:3:"yes";}	Unknown
384	create	2026-01-15 12:00:01	7	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:1:"7";s:4:"city";s:12:"Ondrickatown";s:6:"region";s:53:"5909 Dasia Hill Suite 583\nSouth Sylvia, NV 28812-1310";s:8:"district";s:48:"2276 Lilyan Crest Apt. 612\nRempelburgh, MT 42262";s:8:"postCode";s:5:"83328";s:6:"street";s:18:"45371 Aniya Forges";s:8:"building";s:2:"94";s:9:"apartment";s:2:"53";s:7:"comment";s:13:"Judson Schumm";s:8:"isActive";s:3:"yes";}	Unknown
385	create	2026-01-15 12:00:01	8	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:1:"8";s:4:"city";s:11:"Pacochabury";s:6:"region";s:50:"291 Susie Loaf Apt. 426\nTeresaburgh, CA 28332-7091";s:8:"district";s:46:"167 Bart Curve\nPort Loisborough, AZ 10113-8213";s:8:"postCode";s:5:"19995";s:6:"street";s:25:"479 Palma Views Suite 353";s:8:"building";s:3:"101";s:9:"apartment";s:2:"73";s:7:"comment";s:22:"Miss Natasha Ankunding";s:8:"isActive";s:3:"yes";}	Unknown
386	create	2026-01-15 12:00:01	9	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:1:"9";s:4:"city";s:12:"Candidaville";s:6:"region";s:57:"63887 Augustus Cliffs Suite 879\nNorth Fannyside, CT 68336";s:8:"district";s:54:"195 Hand Mountain Suite 853\nNorth Price, ID 81071-6308";s:8:"postCode";s:10:"74122-9551";s:6:"street";s:29:"57775 Yoshiko Mills Suite 208";s:8:"building";s:2:"38";s:9:"apartment";s:2:"50";s:7:"comment";s:22:"Miss Mikayla Haley PhD";s:8:"isActive";s:3:"yes";}	Unknown
387	create	2026-01-15 12:00:01	10	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"10";s:4:"city";s:11:"Lincolntown";s:6:"region";s:45:"7464 Hand Lane\nNorth Zionmouth, AR 88464-7753";s:8:"district";s:42:"2723 Twila Stravenue\nSouth Orion, ND 25898";s:8:"postCode";s:5:"03245";s:6:"street";s:14:"240 Ethan Fall";s:8:"building";s:2:"67";s:9:"apartment";s:3:"140";s:7:"comment";s:21:"Miss Baby Cruickshank";s:8:"isActive";s:3:"yes";}	Unknown
388	create	2026-01-15 12:00:01	11	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"11";s:4:"city";s:9:"Marcofurt";s:6:"region";s:54:"61246 Gaylord Viaduct Apt. 608\nGermainemouth, IL 19398";s:8:"district";s:43:"250 Grady Locks\nPort Brittanybury, AL 18387";s:8:"postCode";s:10:"48028-9998";s:6:"street";s:25:"2980 Orval Pine Suite 056";s:8:"building";s:3:"172";s:9:"apartment";s:3:"152";s:7:"comment";s:16:"Letha Lindgren V";s:8:"isActive";s:3:"yes";}	Unknown
389	create	2026-01-15 12:00:01	12	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"12";s:4:"city";s:11:"Osinskiside";s:6:"region";s:54:"890 Winnifred Locks Apt. 011\nWest Jayda, LA 47919-5690";s:8:"district";s:57:"2296 Dorothea Crest\nLake Maximilliaborough, MD 53002-8555";s:8:"postCode";s:5:"19440";s:6:"street";s:13:"165 Elda Road";s:8:"building";s:2:"48";s:9:"apartment";s:3:"140";s:7:"comment";s:14:"Howard Streich";s:8:"isActive";s:3:"yes";}	Unknown
390	create	2026-01-15 12:00:01	13	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"13";s:4:"city";s:12:"Vicenteburgh";s:6:"region";s:46:"58725 Antonina Union\nPort Orion, MD 76079-6785";s:8:"district";s:44:"656 Bechtelar Hills\nO'Konland, NM 06493-7741";s:8:"postCode";s:5:"40903";s:6:"street";s:25:"607 Strosin Mews Apt. 575";s:8:"building";s:3:"133";s:9:"apartment";s:3:"144";s:7:"comment";s:15:"Tressie Schuppe";s:8:"isActive";s:3:"yes";}	Unknown
391	create	2026-01-15 12:00:01	14	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"14";s:4:"city";s:11:"New Cordell";s:6:"region";s:52:"5881 Pearlie Views Apt. 510\nJalonberg, IL 82833-4049";s:8:"district";s:51:"254 Monahan Lakes Suite 771\nKertzmannview, OK 75226";s:8:"postCode";s:10:"87432-3578";s:6:"street";s:27:"872 Torphy Rapids Suite 552";s:8:"building";s:2:"84";s:9:"apartment";s:2:"81";s:7:"comment";s:16:"Lloyd Wehner Sr.";s:8:"isActive";s:3:"yes";}	Unknown
392	create	2026-01-15 12:00:01	15	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"15";s:4:"city";s:8:"Jadaside";s:6:"region";s:40:"4526 Selena Union\nLisandrostad, PA 59255";s:8:"district";s:52:"85374 Sienna Ports Apt. 588\nTrompside, HI 62562-0374";s:8:"postCode";s:5:"18175";s:6:"street";s:20:"83068 Marlon Harbors";s:8:"building";s:2:"96";s:9:"apartment";s:2:"17";s:7:"comment";s:13:"Savanah Klein";s:8:"isActive";s:3:"yes";}	Unknown
393	create	2026-01-15 12:00:01	16	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"16";s:4:"city";s:10:"Savionport";s:6:"region";s:52:"668 Ullrich Neck Suite 073\nOttisburgh, WA 79655-5972";s:8:"district";s:43:"558 Leonora Cliffs\nEast Henribury, MD 64598";s:8:"postCode";s:5:"36798";s:6:"street";s:24:"25759 Christiansen Drive";s:8:"building";s:2:"26";s:9:"apartment";s:2:"53";s:7:"comment";s:13:"Jarrod Harris";s:8:"isActive";s:3:"yes";}	Unknown
394	create	2026-01-15 12:00:01	17	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"17";s:4:"city";s:11:"Hudsonshire";s:6:"region";s:40:"595 Hickle Port\nDougmouth, IL 43277-9219";s:8:"district";s:51:"66843 Bradtke Field Suite 583\nWest Shanny, AR 74659";s:8:"postCode";s:10:"76465-6734";s:6:"street";s:12:"339 Olin Dam";s:8:"building";s:3:"177";s:9:"apartment";s:2:"64";s:7:"comment";s:13:"Dana Medhurst";s:8:"isActive";s:3:"yes";}	Unknown
395	create	2026-01-15 12:00:01	18	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"18";s:4:"city";s:10:"Petershire";s:6:"region";s:34:"8645 Lavina Trail\nJostad, NJ 48392";s:8:"district";s:43:"4358 Klocko Walk\nMeaganville, NY 30500-4445";s:8:"postCode";s:10:"91441-1016";s:6:"street";s:27:"2161 Emilie Creek Suite 558";s:8:"building";s:3:"186";s:9:"apartment";s:3:"126";s:7:"comment";s:11:"Lois Schumm";s:8:"isActive";s:3:"yes";}	Unknown
396	create	2026-01-15 12:00:01	19	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"19";s:4:"city";s:12:"Tillmanburgh";s:6:"region";s:40:"8179 Heaney Lights\nSavanahbury, ID 10092";s:8:"district";s:48:"97694 Brown Corners Apt. 303\nRustyside, CO 75291";s:8:"postCode";s:10:"40708-1362";s:6:"street";s:17:"98666 Elody Views";s:8:"building";s:3:"142";s:9:"apartment";s:2:"18";s:7:"comment";s:21:"Dr. Furman Sporer DDS";s:8:"isActive";s:3:"yes";}	Unknown
397	create	2026-01-15 12:00:01	20	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"20";s:4:"city";s:17:"Lake Aryannaburgh";s:6:"region";s:60:"316 Ralph Canyon Suite 187\nEast Antonettaport, TX 62525-4751";s:8:"district";s:44:"6115 Damian Inlet\nWest Valliemouth, SD 38980";s:8:"postCode";s:5:"35616";s:6:"street";s:28:"6280 Kenton Gardens Apt. 540";s:8:"building";s:3:"145";s:9:"apartment";s:2:"53";s:7:"comment";s:11:"Eliezer Toy";s:8:"isActive";s:3:"yes";}	Unknown
398	create	2026-01-15 12:00:01	21	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"21";s:4:"city";s:16:"Port Noreneshire";s:6:"region";s:38:"7124 Marilie Lights\nKochberg, IA 96206";s:8:"district";s:49:"7174 Bruen Islands Suite 299\nWest Alice, OK 70579";s:8:"postCode";s:10:"57920-3351";s:6:"street";s:28:"6653 Tillman Cliffs Apt. 086";s:8:"building";s:3:"153";s:9:"apartment";s:2:"13";s:7:"comment";s:11:"Mateo Stamm";s:8:"isActive";s:3:"yes";}	Unknown
399	create	2026-01-15 12:00:01	22	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"22";s:4:"city";s:10:"Agnesville";s:6:"region";s:44:"207 Friesen Branch\nWinonaport, OR 35665-0365";s:8:"district";s:50:"525 Mortimer View Suite 951\nNorth Keegan, AL 39275";s:8:"postCode";s:10:"65331-9730";s:6:"street";s:27:"12009 Isidro Neck Suite 483";s:8:"building";s:2:"45";s:9:"apartment";s:3:"193";s:7:"comment";s:12:"Jess Kuhn II";s:8:"isActive";s:3:"yes";}	Unknown
400	create	2026-01-15 12:00:01	23	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"23";s:4:"city";s:12:"South Libbie";s:6:"region";s:55:"425 Lance Turnpike Suite 082\nMichaelbury, GA 36704-8917";s:8:"district";s:50:"236 Becker Station Apt. 007\nNew Otisberg, CA 76307";s:8:"postCode";s:5:"80406";s:6:"street";s:17:"4377 Mustafa Glen";s:8:"building";s:3:"192";s:9:"apartment";s:3:"164";s:7:"comment";s:12:"Dimitri Dach";s:8:"isActive";s:3:"yes";}	Unknown
401	create	2026-01-15 12:00:01	24	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"24";s:4:"city";s:10:"West Kiera";s:6:"region";s:60:"12021 Klocko Crossing Apt. 017\nPort Laceyfurt, WY 04345-7740";s:8:"district";s:43:"92578 Moises Mall\nBeahantown, WV 74264-6718";s:8:"postCode";s:5:"27109";s:6:"street";s:31:"763 Bogisich Overpass Suite 865";s:8:"building";s:2:"96";s:9:"apartment";s:3:"177";s:7:"comment";s:14:"Colin Mosciski";s:8:"isActive";s:3:"yes";}	Unknown
402	create	2026-01-15 12:00:01	25	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"25";s:4:"city";s:10:"New Hadley";s:6:"region";s:51:"29428 Moises Loaf Suite 077\nSchillerville, NC 00123";s:8:"district";s:53:"4981 Rocky Viaduct Apt. 508\nNew Santos, OK 86610-0231";s:8:"postCode";s:10:"87895-3737";s:6:"street";s:30:"98365 Lizzie Villages Apt. 620";s:8:"building";s:3:"167";s:9:"apartment";s:3:"174";s:7:"comment";s:15:"Ardith Prohaska";s:8:"isActive";s:3:"yes";}	Unknown
403	create	2026-01-15 12:00:01	26	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"26";s:4:"city";s:9:"Lake Bell";s:6:"region";s:59:"55155 Cormier Forges Suite 737\nFlorencioport, WI 53210-7075";s:8:"district";s:53:"41241 Marcelo Junctions\nPort Calebtown, GA 20199-5377";s:8:"postCode";s:10:"44887-3052";s:6:"street";s:28:"8394 Lacey Heights Suite 801";s:8:"building";s:2:"81";s:9:"apartment";s:2:"76";s:7:"comment";s:14:"Justus Hegmann";s:8:"isActive";s:3:"yes";}	Unknown
404	create	2026-01-15 12:00:01	27	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"27";s:4:"city";s:17:"New Edytheborough";s:6:"region";s:54:"4837 Walter Greens Apt. 228\nSouth Dorianland, SC 37949";s:8:"district";s:44:"71505 Beulah Mews\nMacychester, NH 00808-9586";s:8:"postCode";s:5:"41485";s:6:"street";s:19:"1075 Harley Station";s:8:"building";s:2:"28";s:9:"apartment";s:3:"149";s:7:"comment";s:22:"Mrs. Alysson Walsh Sr.";s:8:"isActive";s:3:"yes";}	Unknown
405	create	2026-01-15 12:00:01	28	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"28";s:4:"city";s:9:"Brownberg";s:6:"region";s:44:"8993 Felicia Summit\nJailynton, NJ 13040-9176";s:8:"district";s:50:"524 Cornelius Spring\nNew Janicestad, VT 32851-0018";s:8:"postCode";s:10:"35483-3336";s:6:"street";s:17:"6408 Ritchie Fall";s:8:"building";s:2:"47";s:9:"apartment";s:3:"135";s:7:"comment";s:17:"Harrison Tremblay";s:8:"isActive";s:3:"yes";}	Unknown
406	create	2026-01-15 12:00:01	29	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"29";s:4:"city";s:18:"South Angelitatown";s:6:"region";s:57:"9847 Chasity Crossroad Suite 899\nRaleighchester, MI 24931";s:8:"district";s:52:"759 DuBuque Wells\nLake Mozellechester, IL 90946-6034";s:8:"postCode";s:5:"54045";s:6:"street";s:29:"20345 Reichel Circle Apt. 683";s:8:"building";s:2:"63";s:9:"apartment";s:2:"67";s:7:"comment";s:18:"Ms. Kimberly Berge";s:8:"isActive";s:3:"yes";}	Unknown
407	create	2026-01-15 12:00:01	30	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"30";s:4:"city";s:10:"Freidaberg";s:6:"region";s:50:"6966 Agustin Manors Apt. 578\nLake Mariah, CA 62113";s:8:"district";s:57:"103 Marjory Groves Apt. 747\nRutherfordview, OK 99058-1575";s:8:"postCode";s:10:"34999-9084";s:6:"street";s:24:"203 Towne Ramp Suite 556";s:8:"building";s:3:"140";s:9:"apartment";s:2:"18";s:7:"comment";s:13:"Nicklaus Hand";s:8:"isActive";s:3:"yes";}	Unknown
408	create	2026-01-15 12:00:01	31	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"31";s:4:"city";s:16:"Pfannerstilltown";s:6:"region";s:47:"51559 Hermann Forest\nRueckerland, ID 20964-1850";s:8:"district";s:49:"21018 Kamron Gardens Suite 496\nPort Ivy, UT 31646";s:8:"postCode";s:10:"91459-0274";s:6:"street";s:15:"3429 Kozey Isle";s:8:"building";s:3:"125";s:9:"apartment";s:3:"105";s:7:"comment";s:16:"Maurine Thompson";s:8:"isActive";s:3:"yes";}	Unknown
409	create	2026-01-15 12:00:01	32	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"32";s:4:"city";s:11:"Clemensstad";s:6:"region";s:52:"80714 Otilia Springs Suite 787\nJacobishire, MA 62753";s:8:"district";s:39:"60363 Gottlieb Hill\nUptonfort, DE 70759";s:8:"postCode";s:5:"01577";s:6:"street";s:26:"9426 Keenan Track Apt. 683";s:8:"building";s:2:"76";s:9:"apartment";s:3:"165";s:7:"comment";s:12:"Kathlyn Veum";s:8:"isActive";s:3:"yes";}	Unknown
410	create	2026-01-15 12:00:01	33	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"33";s:4:"city";s:18:"New Cassandreshire";s:6:"region";s:51:"9947 Abernathy Crest Apt. 908\nRennermouth, WI 36239";s:8:"district";s:53:"4640 Emiliano Mission Suite 837\nWest Simone, IL 56577";s:8:"postCode";s:5:"37335";s:6:"street";s:24:"16748 Runolfsdottir Oval";s:8:"building";s:2:"77";s:9:"apartment";s:3:"166";s:7:"comment";s:14:"Kristian Nolan";s:8:"isActive";s:3:"yes";}	Unknown
411	create	2026-01-15 12:00:01	34	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"34";s:4:"city";s:14:"Jakubowskiview";s:6:"region";s:58:"671 McCullough Courts Suite 916\nNorth Darrinview, NY 15364";s:8:"district";s:50:"9192 Halvorson Divide Apt. 586\nConnburgh, NY 92058";s:8:"postCode";s:10:"35498-9290";s:6:"street";s:17:"8693 Mante Greens";s:8:"building";s:2:"48";s:9:"apartment";s:1:"6";s:7:"comment";s:12:"Rosa Koelpin";s:8:"isActive";s:3:"yes";}	Unknown
412	create	2026-01-15 12:00:01	35	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"35";s:4:"city";s:15:"East Lilyanstad";s:6:"region";s:47:"34752 Kub Greens Apt. 045\nLeoniemouth, IA 69001";s:8:"district";s:41:"373 Glennie Fort\nNew Rosie, MS 70847-5221";s:8:"postCode";s:5:"96727";s:6:"street";s:18:"62648 Kayla Street";s:8:"building";s:2:"83";s:9:"apartment";s:3:"173";s:7:"comment";s:19:"Dr. Karli Osinski I";s:8:"isActive";s:3:"yes";}	Unknown
413	create	2026-01-15 12:00:01	36	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"36";s:4:"city";s:9:"Haagburgh";s:6:"region";s:42:"94225 Georgiana Drives\nNew Keanu, MT 73219";s:8:"district";s:39:"939 Anibal Shoals\nSouth Rylee, DC 12227";s:8:"postCode";s:5:"13710";s:6:"street";s:20:"19400 Kerluke Square";s:8:"building";s:3:"135";s:9:"apartment";s:3:"185";s:7:"comment";s:20:"Ms. Bryana Haley DVM";s:8:"isActive";s:3:"yes";}	Unknown
414	create	2026-01-15 12:00:01	37	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"37";s:4:"city";s:12:"East Wilfred";s:6:"region";s:51:"486 Gulgowski Corner Apt. 033\nLake Jaquan, MD 50234";s:8:"district";s:41:"526 Conroy Pass\nSwiftburgh, IL 84284-9380";s:8:"postCode";s:5:"64390";s:6:"street";s:15:"107 Arjun Falls";s:8:"building";s:3:"192";s:9:"apartment";s:3:"105";s:7:"comment";s:15:"Lilla Lakin PhD";s:8:"isActive";s:3:"yes";}	Unknown
415	create	2026-01-15 12:00:01	38	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"38";s:4:"city";s:15:"Domenickchester";s:6:"region";s:46:"51817 Hilbert Ridge\nGoldnerside, CT 50921-6135";s:8:"district";s:42:"272 Marjorie Streets\nNorth Julia, NM 69251";s:8:"postCode";s:5:"75024";s:6:"street";s:20:"1779 Turner Causeway";s:8:"building";s:2:"95";s:9:"apartment";s:3:"151";s:7:"comment";s:18:"Tremaine Wunsch MD";s:8:"isActive";s:3:"yes";}	Unknown
416	create	2026-01-15 12:00:01	39	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"39";s:4:"city";s:10:"Florineton";s:6:"region";s:42:"4152 Kelley River\nNew Renee, IL 66851-2542";s:8:"district";s:37:"455 Bins Squares\nLake Litzy, OR 90013";s:8:"postCode";s:5:"66680";s:6:"street";s:23:"6125 Bell Isle Apt. 110";s:8:"building";s:2:"71";s:9:"apartment";s:1:"6";s:7:"comment";s:23:"Mrs. Cristal Schumm Sr.";s:8:"isActive";s:3:"yes";}	Unknown
417	create	2026-01-15 12:00:01	40	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"40";s:4:"city";s:9:"Maceybury";s:6:"region";s:43:"3359 Bailey Heights\nMaciport, WV 01732-4768";s:8:"district";s:39:"559 Richie Green\nOndrickaland, KY 99133";s:8:"postCode";s:10:"92104-1814";s:6:"street";s:32:"29899 Salvatore Valleys Apt. 029";s:8:"building";s:3:"105";s:9:"apartment";s:3:"105";s:7:"comment";s:18:"Johnpaul Buckridge";s:8:"isActive";s:3:"yes";}	Unknown
418	create	2026-01-15 12:00:01	41	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"41";s:4:"city";s:12:"East Frances";s:6:"region";s:39:"5460 Sallie Divide\nBlockville, SD 03525";s:8:"district";s:64:"373 Rodriguez Radial Suite 706\nNorth Maverickstad, VA 80707-4853";s:8:"postCode";s:10:"90559-2093";s:6:"street";s:29:"358 Alessia Station Suite 296";s:8:"building";s:3:"140";s:9:"apartment";s:3:"147";s:7:"comment";s:28:"Prof. Charlene McDermott III";s:8:"isActive";s:3:"yes";}	Unknown
419	create	2026-01-15 12:00:01	42	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"42";s:4:"city";s:9:"Adamhaven";s:6:"region";s:42:"42532 Sandra Flat\nNorth Joy, FL 48917-6152";s:8:"district";s:40:"80459 Towne Cove\nIsmaelchester, OK 26070";s:8:"postCode";s:10:"79988-4639";s:6:"street";s:20:"13636 Zackery Greens";s:8:"building";s:2:"22";s:9:"apartment";s:2:"37";s:7:"comment";s:13:"Nikki Gaylord";s:8:"isActive";s:3:"yes";}	Unknown
420	create	2026-01-15 12:00:01	43	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"43";s:4:"city";s:9:"Betteside";s:6:"region";s:44:"4217 Augustus Square\nOrlandchester, OK 34760";s:8:"district";s:60:"7096 Crona Curve Suite 310\nLake Reinholdburgh, NH 28507-7617";s:8:"postCode";s:5:"04206";s:6:"street";s:30:"8262 Trantow Springs Suite 443";s:8:"building";s:3:"132";s:9:"apartment";s:2:"33";s:7:"comment";s:14:"Justyn Ruecker";s:8:"isActive";s:3:"yes";}	Unknown
421	create	2026-01-15 12:00:01	44	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"44";s:4:"city";s:13:"Hansenchester";s:6:"region";s:54:"52137 Feest Walk Apt. 218\nNew Lillyberg, PA 50749-6669";s:8:"district";s:48:"25461 Macejkovic Land\nLake Carlee, ID 25139-8068";s:8:"postCode";s:10:"41465-5394";s:6:"street";s:17:"724 Barton Forges";s:8:"building";s:2:"13";s:9:"apartment";s:3:"185";s:7:"comment";s:16:"Deondre Lindgren";s:8:"isActive";s:3:"yes";}	Unknown
422	create	2026-01-15 12:00:01	45	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"45";s:4:"city";s:12:"Hildaborough";s:6:"region";s:43:"3082 Rohan Bridge\nOliverberg, ND 30165-2077";s:8:"district";s:62:"54463 Elmore Wells Suite 821\nEast Aliyahborough, NH 82968-1214";s:8:"postCode";s:10:"36054-8494";s:6:"street";s:32:"61398 Romaguera Valleys Apt. 646";s:8:"building";s:2:"48";s:9:"apartment";s:2:"39";s:7:"comment";s:15:"Rosemarie Hayes";s:8:"isActive";s:3:"yes";}	Unknown
423	create	2026-01-15 12:00:01	46	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"46";s:4:"city";s:12:"Schustertown";s:6:"region";s:46:"25290 Krystel Prairie\nSouth Giovanni, CA 96891";s:8:"district";s:56:"7314 Pauline Route Suite 732\nEast Kirstenville, TN 36304";s:8:"postCode";s:10:"11120-5859";s:6:"street";s:19:"99211 Amira Viaduct";s:8:"building";s:3:"152";s:9:"apartment";s:3:"135";s:7:"comment";s:12:"Avery Glover";s:8:"isActive";s:3:"yes";}	Unknown
424	create	2026-01-15 12:00:01	47	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"47";s:4:"city";s:13:"North Emerald";s:6:"region";s:55:"805 Kamille Ports Apt. 495\nNorth Ivaland, WV 25591-9485";s:8:"district";s:43:"89714 Lubowitz Passage\nManuelland, WI 03993";s:8:"postCode";s:5:"62656";s:6:"street";s:18:"38018 Metz Viaduct";s:8:"building";s:2:"72";s:9:"apartment";s:3:"118";s:7:"comment";s:15:"Dale Macejkovic";s:8:"isActive";s:3:"yes";}	Unknown
425	create	2026-01-15 12:00:01	48	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"48";s:4:"city";s:16:"South Glendafurt";s:6:"region";s:45:"2224 Alysa Walks\nGulgowskiberg, IL 09042-8800";s:8:"district";s:51:"229 Davonte Roads Apt. 487\nNorth Angelica, NM 99575";s:8:"postCode";s:10:"36783-7581";s:6:"street";s:18:"49792 Mariela Well";s:8:"building";s:3:"158";s:9:"apartment";s:2:"34";s:7:"comment";s:9:"Lane Torp";s:8:"isActive";s:3:"yes";}	Unknown
426	create	2026-01-15 12:00:01	49	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"49";s:4:"city";s:13:"Baileyborough";s:6:"region";s:50:"30638 Prohaska Springs Apt. 396\nStanport, FL 94436";s:8:"district";s:55:"928 Bartoletti Trail Suite 067\nHaleyberg, NE 97383-0614";s:8:"postCode";s:10:"59502-3664";s:6:"street";s:14:"184 Yundt Oval";s:8:"building";s:3:"152";s:9:"apartment";s:2:"71";s:7:"comment";s:12:"Grace Little";s:8:"isActive";s:3:"yes";}	Unknown
427	create	2026-01-15 12:00:01	50	App\\Entity\\Address	1768478401	a:10:{s:2:"id";s:2:"50";s:4:"city";s:14:"Bartolettiport";s:6:"region";s:44:"151 Maurice Coves\nWest Dashawnstad, WI 13949";s:8:"district";s:47:"8612 Janie Harbor Suite 813\nNew Loyce, MO 00913";s:8:"postCode";s:5:"16486";s:6:"street";s:15:"784 Bosco Lodge";s:8:"building";s:3:"104";s:9:"apartment";s:2:"88";s:7:"comment";s:14:"Jamil Medhurst";s:8:"isActive";s:3:"yes";}	Unknown
\.


--
-- Data for Name: label; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.label (id, name, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
\.


--
-- Data for Name: language; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.language (id, name, code, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	English	en	2018-07-19 20:31:09	2018-07-19 20:31:12	admin	\N	t
2	German	de	2018-07-19 20:31:09	2018-07-19 20:31:12	admin	\N	t
3	Polish	pl	2018-07-19 20:31:09	2018-07-19 20:31:12	admin	\N	t
4	Ukrainian	ua	2018-07-19 20:31:09	2018-07-19 20:31:12	admin	\N	t
5	Spanish	es	2018-07-19 20:31:09	2018-07-19 20:31:12	admin	\N	t
6	French	fr	2018-07-19 20:31:09	2018-07-19 20:31:12	admin	\N	t
7	Italian	it	2018-07-19 20:31:09	2018-07-19 20:31:12	admin	\N	t
\.


--
-- Data for Name: module; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.module (id, name, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	Address	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
2	Client	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
3	Contact	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
4	Contact type	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
5	Country	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
6	Document	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
7	Label	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
8	File	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
9	Group	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
10	History	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
11	Module	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
12	Project	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
13	Project status	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
14	Project type	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
15	Role	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
16	Task	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
17	Task status	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
18	User	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
19	Other	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
\.


--
-- Data for Name: project; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project (id, client_id, status_id, type_id, name, description, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	1	3	2	Hope Pagac	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
2	1	2	3	Mustafa Davis	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
3	1	3	3	Delores Miller	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
4	2	1	2	Prof. Colby Gislason I	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
5	2	2	3	Eldon Lindgren DVM	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
6	2	3	2	Dr. Rosanna Medhurst	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
7	3	2	1	Dustin O'Conner	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
8	3	1	1	Alejandra Armstrong MD	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
9	3	1	1	Travis Shields Sr.	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
10	4	3	1	Mrs. Freda Quitzon II	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
11	4	2	3	Izabella Hackett	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
12	4	2	1	Dr. Marcella Keeling II	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
13	5	2	1	Lilly Moen	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
14	5	3	2	Ollie Walter	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
15	5	2	2	Dr. Peter Hickle	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
16	6	3	1	Hulda Kuhn	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
17	6	1	1	Preston Batz	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
18	6	1	2	Brian Gerlach	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
19	7	1	1	Marcelle Windler	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
20	7	2	1	Ms. Estefania Haley Sr.	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
21	7	2	2	Melyssa Stamm	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
22	8	2	3	Vivienne Collins V	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
23	8	2	1	Susan Hills	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
24	8	2	3	Anthony Nicolas II	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
25	9	2	2	Freda Hyatt	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
26	9	3	3	Mr. Edwardo McClure	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
27	9	3	2	Lenna Sanford	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
28	10	2	3	Prof. Dorian Waters	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
29	10	3	3	Garry Carroll Sr.	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
30	10	3	3	Baylee Carroll	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
\.


--
-- Data for Name: project_document; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project_document (project_id, document_id) FROM stdin;
\.


--
-- Data for Name: project_status; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project_status (id, name, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	Open	2018-06-17 10:46:22	2018-06-17 10:46:22	admin	admin	t
2	In Progress	2018-06-17 09:17:39	2018-06-17 09:17:39	\N	\N	t
3	Closed	2018-06-17 10:26:45	2018-06-17 10:27:48	\N	\N	t
\.


--
-- Data for Name: project_type; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project_type (id, name, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	Internal	2018-07-19 20:31:09	2018-07-19 20:31:12	admin	\N	t
2	External	2018-07-19 20:31:09	2018-07-19 20:31:12	admin	\N	t
3	Other	2018-07-19 20:31:09	2018-07-19 20:31:12	admin	\N	t
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.refresh_tokens (id, refresh_token, username, valid) FROM stdin;
\.


--
-- Data for Name: role; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.role (id, module_id, name, role, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	1	List	ROLE_ADDRESS_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
2	1	Create	ROLE_ADDRESS_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
3	1	Show	ROLE_ADDRESS_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
4	1	Update	ROLE_ADDRESS_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
5	1	Delete	ROLE_ADDRESS_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
6	2	List	ROLE_CLIENT_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
7	2	Create	ROLE_CLIENT_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
8	2	Show	ROLE_CLIENT_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
9	2	Update	ROLE_CLIENT_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
10	2	Delete	ROLE_CLIENT_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
11	3	List	ROLE_CONTACT_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
12	3	Create	ROLE_CONTACT_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
13	3	Show	ROLE_CONTACT_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
14	3	Update	ROLE_CONTACT_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
15	3	Delete	ROLE_CONTACT_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
16	4	List	ROLE_CONTACT_TYPE_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
17	4	Create	ROLE_CONTACT_TYPE_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
18	4	Show	ROLE_CONTACT_TYPE_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
19	4	Update	ROLE_CONTACT_TYPE_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
20	4	Delete	ROLE_CONTACT_TYPE_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
21	5	List	ROLE_COUNTRY_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
22	5	Create	ROLE_COUNTRY_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
23	5	Show	ROLE_COUNTRY_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
24	5	Update	ROLE_COUNTRY_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
25	5	Delete	ROLE_COUNTRY_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
26	6	List	ROLE_DOCUMENT_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
27	6	Create	ROLE_DOCUMENT_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
28	6	Show	ROLE_DOCUMENT_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
29	6	Update	ROLE_DOCUMENT_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
30	6	Delete	ROLE_DOCUMENT_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
31	7	List	ROLE_LABEL_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
32	7	Create	ROLE_LABEL_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
33	7	Show	ROLE_LABEL_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
34	7	Update	ROLE_LABEL_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
35	7	Delete	ROLE_LABEL_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
36	8	List	ROLE_FILE_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
37	8	Create	ROLE_FILE_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
38	8	Show	ROLE_FILE_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
39	8	Update	ROLE_FILE_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
40	8	Delete	ROLE_FILE_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
41	8	Download	ROLE_FILE_DOWNLOAD	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
42	9	List	ROLE_GROUP_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
43	9	Create	ROLE_GROUP_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
44	9	Show	ROLE_GROUP_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
45	9	Update	ROLE_GROUP_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
46	9	Delete	ROLE_GROUP_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
47	10	List	ROLE_HISTORY_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
48	11	List	ROLE_MODULE_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
49	11	Create	ROLE_MODULE_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
50	11	Show	ROLE_MODULE_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
51	11	Update	ROLE_MODULE_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
52	11	Delete	ROLE_MODULE_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
53	12	List	ROLE_PROJECT_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
54	12	Create	ROLE_PROJECT_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
55	12	Show	ROLE_PROJECT_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
56	12	Update	ROLE_PROJECT_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
57	12	Delete	ROLE_PROJECT_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
58	13	List	ROLE_PROJECT_STATUS_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
59	13	Create	ROLE_PROJECT_STATUS_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
60	13	Show	ROLE_PROJECT_STATUS_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
61	13	Update	ROLE_PROJECT_STATUS_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
62	13	Delete	ROLE_PROJECT_STATUS_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
63	14	List	ROLE_PROJECT_TYPE_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
64	14	Create	ROLE_PROJECT_TYPE_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
65	14	Show	ROLE_PROJECT_TYPE_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
66	14	Update	ROLE_PROJECT_TYPE_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
67	14	Delete	ROLE_PROJECT_TYPE_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
68	15	List	ROLE_ROLE_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
69	15	Create	ROLE_ROLE_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
70	15	Show	ROLE_ROLE_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
71	15	Update	ROLE_ROLE_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
72	15	Delete	ROLE_ROLE_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
73	16	List	ROLE_TASK_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
74	16	Create	ROLE_TASK_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
75	16	Show	ROLE_TASK_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
76	16	Update	ROLE_TASK_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
77	16	Delete	ROLE_TASK_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
78	16	Deadline	ROLE_TASK_DEADLINE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
79	17	List	ROLE_TASK_STATUS_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
80	17	Create	ROLE_TASK_STATUS_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
81	17	Show	ROLE_TASK_STATUS_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
82	17	Update	ROLE_TASK_STATUS_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
83	17	Delete	ROLE_TASK_STATUS_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
84	18	List	ROLE_USER_LIST	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
85	18	Create	ROLE_USER_CREATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
86	18	Show	ROLE_USER_SHOW	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
87	18	Update	ROLE_USER_UPDATE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
88	18	Delete	ROLE_USER_DELETE	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
89	18	Dashboard	ROLE_USER_DASHBOARD	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
90	19	Search	ROLE_OTHER_SEARCH	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
91	19	Calendar	ROLE_OTHER_CALENDAR	2026-01-15 12:00:00	2026-01-15 12:00:00	\N	\N	t
\.


--
-- Data for Name: task; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.task (id, project_id, assignee_id, status_id, name, description, deadline, time_estimated, time_spent, google_event_id, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	1	1	2	Miracle Greenfelder V	\N	2026-01-29	1080	1020	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
2	1	1	3	Osvaldo Ward	\N	2026-01-15	1320	960	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
3	1	1	1	Newton Wolf	\N	2025-12-25	1680	1680	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
4	2	1	3	Jaylon Gottlieb	\N	2026-01-15	1080	1680	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
5	2	1	1	Nick Jacobson DVM	\N	2025-12-25	1740	1620	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
6	2	1	2	Orrin Sawayn	\N	2026-01-20	1020	1560	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
7	3	1	1	Mrs. Lesly Connelly MD	\N	2026-02-04	960	1800	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
8	3	1	1	Miss Annalise Murray II	\N	2026-02-03	1140	1020	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
9	3	1	2	Megane Kshlerin	\N	2026-01-10	1680	1380	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
10	4	1	2	Wallace Ritchie	\N	2026-01-13	1560	960	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
11	4	1	1	Mallory Krajcik	\N	2026-02-03	1440	1140	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
12	4	1	3	Mr. Jeromy Herman DDS	\N	2026-01-23	1080	1560	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
13	5	1	1	Mia Hauck	\N	2026-02-02	1320	1200	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
14	5	1	1	Miss Aliyah Volkman Sr.	\N	2026-01-15	1680	1680	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
15	5	1	1	Dr. Gaylord Thompson	\N	2026-01-21	1380	1020	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
16	6	1	1	Stefan Auer	\N	2026-01-24	1440	960	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
17	6	1	3	Marques Lesch	\N	2026-01-13	1680	1500	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
18	6	1	3	Dr. Bud Swift	\N	2025-12-19	1200	1620	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
19	7	1	3	Katelyn Frami Jr.	\N	2025-12-21	1680	1560	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
20	7	1	3	Prof. Jaime Davis	\N	2026-01-17	1380	1740	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
21	7	1	1	Fredrick Nitzsche	\N	2026-01-04	960	1080	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
22	8	1	1	Dr. Oren Barrows	\N	2026-01-22	1320	1680	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
23	8	1	3	Imelda Brekke I	\N	2026-01-02	1500	1620	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
24	8	1	3	Hiram Kessler	\N	2026-02-04	1260	1080	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
25	9	1	3	Dr. Dangelo Walsh	\N	2025-12-24	1500	1380	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
26	9	1	3	Aubree Skiles	\N	2026-01-22	1500	900	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
27	9	1	1	Ms. Gerda Yost MD	\N	2026-01-20	960	1440	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
28	10	1	1	Lera Walsh	\N	2026-02-02	1500	1260	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
29	10	1	1	Albertha Jacobs	\N	2026-01-07	960	1380	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
30	10	1	1	Reyna Hermann	\N	2026-02-08	1620	1440	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
31	11	1	3	Devyn Donnelly	\N	2026-01-29	1200	960	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
32	11	1	3	Ms. Leonora Nicolas MD	\N	2025-12-20	1380	1500	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
33	11	1	2	Dortha Walker III	\N	2026-02-09	1020	1440	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
34	12	1	1	Ludie Auer	\N	2025-12-25	1680	1260	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
35	12	1	1	Sarina Lehner	\N	2026-02-06	1200	1080	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
36	12	1	1	Gregorio Schneider II	\N	2026-01-21	1620	1380	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
37	13	1	3	Dr. Carmen Feil MD	\N	2026-01-29	900	1500	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
38	13	1	3	Janessa Heaney	\N	2026-02-10	1440	1560	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
39	13	1	3	Oda Fadel	\N	2026-02-09	1200	1260	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
40	14	1	2	Cristopher Reichert	\N	2026-01-06	1800	1080	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
41	14	1	2	Mrs. Yvonne Bartell DVM	\N	2026-01-14	900	1260	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
42	14	1	3	Brittany VonRueden	\N	2026-01-22	1140	1800	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
43	15	1	3	Dr. Jesus Schinner	\N	2025-12-18	1020	1020	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
44	15	1	3	Durward Ratke III	\N	2026-01-24	1560	1740	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
45	15	1	2	Mr. Vladimir Funk Jr.	\N	2026-02-01	1020	1380	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
46	16	1	1	Ezra Dooley	\N	2026-01-21	1020	1740	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
47	16	1	3	Dr. Nicolette Wisoky	\N	2026-02-11	1020	1740	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
48	16	1	1	Mrs. Evelyn Gleichner IV	\N	2026-02-06	1020	1080	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
49	17	1	3	Gudrun Hartmann	\N	2026-01-08	1020	1380	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
50	17	1	1	Audra Adams DDS	\N	2026-01-03	1320	900	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
51	17	1	1	Nash Feil I	\N	2025-12-24	1560	1080	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
52	18	1	3	Mr. Terrence Schuster	\N	2025-12-21	900	1620	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
53	18	1	3	Name Kling	\N	2025-12-28	1560	1140	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
54	18	1	1	Elisha Ernser	\N	2025-12-17	960	1260	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
55	19	1	3	Horacio DuBuque Sr.	\N	2025-12-21	1560	1800	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
56	19	1	2	Arnold Marks	\N	2025-12-31	900	1740	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
57	19	1	2	Dr. Hilton Haley MD	\N	2025-12-23	1500	1380	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
58	20	1	3	Moshe Gulgowski	\N	2026-01-05	900	1500	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
59	20	1	2	Prof. Kaley Rutherford	\N	2026-01-23	1140	1800	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
60	20	1	2	Ms. Leora Morar	\N	2026-01-04	1380	900	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
61	21	1	1	Sheridan Harber	\N	2026-02-12	1620	1080	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
62	21	1	3	Orval Maggio	\N	2026-02-03	1800	1140	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
63	21	1	2	Jennifer Gaylord V	\N	2026-02-03	1200	1320	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
64	22	1	1	Prof. Madalyn Nader MD	\N	2025-12-22	1320	1080	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
65	22	1	2	Dr. Diego Dietrich IV	\N	2025-12-22	1320	1020	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
66	22	1	2	Liza Ankunding	\N	2026-01-20	1800	960	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
67	23	1	3	Shaniya Marvin	\N	2025-12-29	900	1560	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
68	23	1	2	Mr. Keith Jones	\N	2026-01-25	1260	1020	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
69	23	1	2	Ahmad Mosciski	\N	2026-01-19	1140	1620	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
70	24	1	1	Ms. Rebeka Bashirian IV	\N	2026-01-14	1260	900	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
71	24	1	3	Karl Leuschke	\N	2025-12-31	1680	1320	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
72	24	1	2	Devante Metz	\N	2026-02-08	1500	900	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
73	25	1	2	Davion Moore	\N	2026-01-07	1260	1500	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
74	25	1	2	Jannie Kirlin	\N	2026-01-06	960	1020	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
75	25	1	3	Dr. Keegan Rowe II	\N	2026-02-01	1800	1200	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
76	26	1	2	Granville Bayer Sr.	\N	2026-01-29	1500	1680	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
77	26	1	3	Prof. Randy Jaskolski MD	\N	2026-02-05	1740	1260	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
78	26	1	2	Mitchell Monahan Sr.	\N	2026-01-19	1440	1620	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
79	27	1	2	Dr. Cecelia D'Amore MD	\N	2026-02-05	1680	1140	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
80	27	1	3	Colt Rau	\N	2026-01-19	960	1440	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
81	27	1	2	Laury Osinski Sr.	\N	2026-01-21	1020	900	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
82	28	1	1	Avery Carroll	\N	2025-12-23	1320	960	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
83	28	1	1	Mariah Rosenbaum	\N	2025-12-29	1020	1200	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
84	28	1	3	Caleb Bauch	\N	2026-02-04	1560	1140	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
85	29	1	2	Tomas D'Amore	\N	2026-01-19	1620	1440	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
86	29	1	3	Price Hammes	\N	2026-01-17	1620	1380	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
87	29	1	3	Armand Oberbrunner	\N	2025-12-16	1800	1440	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
88	30	1	2	Mossie Cole	\N	2026-01-27	900	1200	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
89	30	1	3	Giovanny Klocko	\N	2025-12-16	900	1080	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
90	30	1	2	Dwight Conroy	\N	2026-01-23	960	900	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
\.


--
-- Data for Name: task_status; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.task_status (id, name, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	To do	2018-06-17 09:06:06	2018-06-17 09:06:06	admin	admin	t
2	In progress	2018-06-17 09:03:09	2018-06-17 09:03:09	admin	admin	t
3	Done	2018-06-17 09:02:45	2018-06-17 09:02:45	admin	admin	t
\.


--
-- Data for Name: user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."user" (id, language_id, username, password, name, email, is_google_sync_enabled, google_access_token, google_calendars, google_calendar_id, created_at, updated_at, created_by, updated_by, is_active) FROM stdin;
1	1	demo	$2y$13$NCDkTle.daxHdwGBwPy.reGnIWpjRalqV1JR4l770iO403kzYszd6	London Renner	demo	f	\N	\N	\N	2026-01-15 12:00:01	2026-01-15 12:00:01	\N	\N	t
\.


--
-- Data for Name: user_group; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_group (user_id, group_id) FROM stdin;
1	1
\.


--
-- Name: address_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.address_id_seq', 50, true);


--
-- Name: client_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.client_id_seq', 10, true);


--
-- Name: contact_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.contact_id_seq', 20, true);


--
-- Name: contact_type_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.contact_type_id_seq', 5, true);


--
-- Name: country_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.country_id_seq', 5, true);


--
-- Name: document_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.document_id_seq', 90, true);


--
-- Name: file_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.file_id_seq', 20, true);


--
-- Name: group_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.group_id_seq', 1, true);


--
-- Name: history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.history_id_seq', 427, true);


--
-- Name: label_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.label_id_seq', 1, false);


--
-- Name: language_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.language_id_seq', 7, true);


--
-- Name: module_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.module_id_seq', 19, true);


--
-- Name: project_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.project_id_seq', 30, true);


--
-- Name: project_status_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.project_status_id_seq', 3, true);


--
-- Name: project_type_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.project_type_id_seq', 3, true);


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.refresh_tokens_id_seq', 1, false);


--
-- Name: role_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.role_id_seq', 91, true);


--
-- Name: task_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.task_id_seq', 90, true);


--
-- Name: task_status_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.task_status_id_seq', 3, true);


--
-- Name: user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.user_id_seq', 1, true);


--
-- Name: address address_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.address
    ADD CONSTRAINT address_pkey PRIMARY KEY (id);


--
-- Name: client_label client_label_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_label
    ADD CONSTRAINT client_label_pkey PRIMARY KEY (client_id, label_id);


--
-- Name: client client_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client
    ADD CONSTRAINT client_pkey PRIMARY KEY (id);


--
-- Name: contact contact_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contact
    ADD CONSTRAINT contact_pkey PRIMARY KEY (id);


--
-- Name: contact_type contact_type_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contact_type
    ADD CONSTRAINT contact_type_pkey PRIMARY KEY (id);


--
-- Name: country country_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.country
    ADD CONSTRAINT country_pkey PRIMARY KEY (id);


--
-- Name: doctrine_migration_versions doctrine_migration_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctrine_migration_versions
    ADD CONSTRAINT doctrine_migration_versions_pkey PRIMARY KEY (version);


--
-- Name: document_file document_file_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document_file
    ADD CONSTRAINT document_file_pkey PRIMARY KEY (document_id, file_id);


--
-- Name: document document_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document
    ADD CONSTRAINT document_pkey PRIMARY KEY (id);


--
-- Name: file file_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.file
    ADD CONSTRAINT file_pkey PRIMARY KEY (id);


--
-- Name: group group_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."group"
    ADD CONSTRAINT group_pkey PRIMARY KEY (id);


--
-- Name: group_role group_role_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.group_role
    ADD CONSTRAINT group_role_pkey PRIMARY KEY (group_id, role_id);


--
-- Name: history history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.history
    ADD CONSTRAINT history_pkey PRIMARY KEY (id);


--
-- Name: label label_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.label
    ADD CONSTRAINT label_pkey PRIMARY KEY (id);


--
-- Name: language language_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.language
    ADD CONSTRAINT language_pkey PRIMARY KEY (id);


--
-- Name: module module_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.module
    ADD CONSTRAINT module_pkey PRIMARY KEY (id);


--
-- Name: project_document project_document_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_document
    ADD CONSTRAINT project_document_pkey PRIMARY KEY (project_id, document_id);


--
-- Name: project project_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT project_pkey PRIMARY KEY (id);


--
-- Name: project_status project_status_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_status
    ADD CONSTRAINT project_status_pkey PRIMARY KEY (id);


--
-- Name: project_type project_type_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_type
    ADD CONSTRAINT project_type_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: role role_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role
    ADD CONSTRAINT role_pkey PRIMARY KEY (id);


--
-- Name: task task_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task
    ADD CONSTRAINT task_pkey PRIMARY KEY (id);


--
-- Name: task_status task_status_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task_status
    ADD CONSTRAINT task_status_pkey PRIMARY KEY (id);


--
-- Name: user_group user_group_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_group
    ADD CONSTRAINT user_group_pkey PRIMARY KEY (user_id, group_id);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (id);


--
-- Name: idx_2b2bba8393cb796c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_2b2bba8393cb796c ON public.document_file USING btree (file_id);


--
-- Name: idx_2b2bba83c33f7837; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_2b2bba83c33f7837 ON public.document_file USING btree (document_id);


--
-- Name: idx_2fb3d0ee19eb6921; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_2fb3d0ee19eb6921 ON public.project USING btree (client_id);


--
-- Name: idx_2fb3d0ee6bf700bd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_2fb3d0ee6bf700bd ON public.project USING btree (status_id);


--
-- Name: idx_2fb3d0eec54c8c93; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_2fb3d0eec54c8c93 ON public.project USING btree (type_id);


--
-- Name: idx_4c62e63819eb6921; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_4c62e63819eb6921 ON public.contact USING btree (client_id);


--
-- Name: idx_4c62e6385f63ad12; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_4c62e6385f63ad12 ON public.contact USING btree (contact_type_id);


--
-- Name: idx_527edb25166d1f9c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_527edb25166d1f9c ON public.task USING btree (project_id);


--
-- Name: idx_527edb2559ec7d60; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_527edb2559ec7d60 ON public.task USING btree (assignee_id);


--
-- Name: idx_527edb256bf700bd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_527edb256bf700bd ON public.task USING btree (status_id);


--
-- Name: idx_57698a6aafc2b591; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_57698a6aafc2b591 ON public.role USING btree (module_id);


--
-- Name: idx_7e33d11ad60322ac; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_7e33d11ad60322ac ON public.group_role USING btree (role_id);


--
-- Name: idx_7e33d11afe54d947; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_7e33d11afe54d947 ON public.group_role USING btree (group_id);


--
-- Name: idx_8d93d64982f1baf4; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_8d93d64982f1baf4 ON public."user" USING btree (language_id);


--
-- Name: idx_8f02bf9da76ed395; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_8f02bf9da76ed395 ON public.user_group USING btree (user_id);


--
-- Name: idx_8f02bf9dfe54d947; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_8f02bf9dfe54d947 ON public.user_group USING btree (group_id);


--
-- Name: idx_adcacc5f19eb6921; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_adcacc5f19eb6921 ON public.client_label USING btree (client_id);


--
-- Name: idx_adcacc5f33b92f39; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_adcacc5f33b92f39 ON public.client_label USING btree (label_id);


--
-- Name: idx_d4e6f8119eb6921; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_d4e6f8119eb6921 ON public.address USING btree (client_id);


--
-- Name: idx_d4e6f81f92f3e70; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_d4e6f81f92f3e70 ON public.address USING btree (country_id);


--
-- Name: idx_d8698a7619eb6921; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_d8698a7619eb6921 ON public.document USING btree (client_id);


--
-- Name: idx_e52701ad166d1f9c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_e52701ad166d1f9c ON public.project_document USING btree (project_id);


--
-- Name: idx_e52701adc33f7837; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_e52701adc33f7837 ON public.project_document USING btree (document_id);


--
-- Name: uniq_57698a6a57698a6a; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_57698a6a57698a6a ON public.role USING btree (role);


--
-- Name: uniq_6dc044c55e237e06; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_6dc044c55e237e06 ON public."group" USING btree (name);


--
-- Name: uniq_8d93d649e7927c74; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_8d93d649e7927c74 ON public."user" USING btree (email);


--
-- Name: uniq_8d93d649f85e0677; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_8d93d649f85e0677 ON public."user" USING btree (username);


--
-- Name: uniq_9bace7e1c74f2195; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_9bace7e1c74f2195 ON public.refresh_tokens USING btree (refresh_token);


--
-- Name: uniq_c2426285e237e06; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_c2426285e237e06 ON public.module USING btree (name);


--
-- Name: uniq_c7440455f85e0677; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_c7440455f85e0677 ON public.client USING btree (username);


--
-- Name: document_file fk_2b2bba8393cb796c; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document_file
    ADD CONSTRAINT fk_2b2bba8393cb796c FOREIGN KEY (file_id) REFERENCES public.file(id) ON DELETE CASCADE;


--
-- Name: document_file fk_2b2bba83c33f7837; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document_file
    ADD CONSTRAINT fk_2b2bba83c33f7837 FOREIGN KEY (document_id) REFERENCES public.document(id) ON DELETE CASCADE;


--
-- Name: project fk_2fb3d0ee19eb6921; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT fk_2fb3d0ee19eb6921 FOREIGN KEY (client_id) REFERENCES public.client(id);


--
-- Name: project fk_2fb3d0ee6bf700bd; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT fk_2fb3d0ee6bf700bd FOREIGN KEY (status_id) REFERENCES public.project_status(id);


--
-- Name: project fk_2fb3d0eec54c8c93; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT fk_2fb3d0eec54c8c93 FOREIGN KEY (type_id) REFERENCES public.project_type(id);


--
-- Name: contact fk_4c62e63819eb6921; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contact
    ADD CONSTRAINT fk_4c62e63819eb6921 FOREIGN KEY (client_id) REFERENCES public.client(id);


--
-- Name: contact fk_4c62e6385f63ad12; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contact
    ADD CONSTRAINT fk_4c62e6385f63ad12 FOREIGN KEY (contact_type_id) REFERENCES public.contact_type(id);


--
-- Name: task fk_527edb25166d1f9c; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task
    ADD CONSTRAINT fk_527edb25166d1f9c FOREIGN KEY (project_id) REFERENCES public.project(id);


--
-- Name: task fk_527edb2559ec7d60; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task
    ADD CONSTRAINT fk_527edb2559ec7d60 FOREIGN KEY (assignee_id) REFERENCES public."user"(id);


--
-- Name: task fk_527edb256bf700bd; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.task
    ADD CONSTRAINT fk_527edb256bf700bd FOREIGN KEY (status_id) REFERENCES public.task_status(id);


--
-- Name: role fk_57698a6aafc2b591; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role
    ADD CONSTRAINT fk_57698a6aafc2b591 FOREIGN KEY (module_id) REFERENCES public.module(id);


--
-- Name: group_role fk_7e33d11ad60322ac; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.group_role
    ADD CONSTRAINT fk_7e33d11ad60322ac FOREIGN KEY (role_id) REFERENCES public.role(id) ON DELETE CASCADE;


--
-- Name: group_role fk_7e33d11afe54d947; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.group_role
    ADD CONSTRAINT fk_7e33d11afe54d947 FOREIGN KEY (group_id) REFERENCES public."group"(id) ON DELETE CASCADE;


--
-- Name: user fk_8d93d64982f1baf4; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT fk_8d93d64982f1baf4 FOREIGN KEY (language_id) REFERENCES public.language(id);


--
-- Name: user_group fk_8f02bf9da76ed395; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_group
    ADD CONSTRAINT fk_8f02bf9da76ed395 FOREIGN KEY (user_id) REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: user_group fk_8f02bf9dfe54d947; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_group
    ADD CONSTRAINT fk_8f02bf9dfe54d947 FOREIGN KEY (group_id) REFERENCES public."group"(id) ON DELETE CASCADE;


--
-- Name: client_label fk_adcacc5f19eb6921; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_label
    ADD CONSTRAINT fk_adcacc5f19eb6921 FOREIGN KEY (client_id) REFERENCES public.client(id) ON DELETE CASCADE;


--
-- Name: client_label fk_adcacc5f33b92f39; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_label
    ADD CONSTRAINT fk_adcacc5f33b92f39 FOREIGN KEY (label_id) REFERENCES public.label(id) ON DELETE CASCADE;


--
-- Name: address fk_d4e6f8119eb6921; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.address
    ADD CONSTRAINT fk_d4e6f8119eb6921 FOREIGN KEY (client_id) REFERENCES public.client(id);


--
-- Name: address fk_d4e6f81f92f3e70; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.address
    ADD CONSTRAINT fk_d4e6f81f92f3e70 FOREIGN KEY (country_id) REFERENCES public.country(id);


--
-- Name: document fk_d8698a7619eb6921; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document
    ADD CONSTRAINT fk_d8698a7619eb6921 FOREIGN KEY (client_id) REFERENCES public.client(id);


--
-- Name: project_document fk_e52701ad166d1f9c; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_document
    ADD CONSTRAINT fk_e52701ad166d1f9c FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE CASCADE;


--
-- Name: project_document fk_e52701adc33f7837; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.project_document
    ADD CONSTRAINT fk_e52701adc33f7837 FOREIGN KEY (document_id) REFERENCES public.document(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict iWp4hIeFmhmgAn45g1H7FqMQzLgrnI2fy2TWQClGK4tBAXYKeYSmI8WcNfi3I5l

