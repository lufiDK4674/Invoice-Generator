"""
PDF Generator Service using ReportLab.
Produces a professional invoice PDF with:
  - Header (logo + org name + contact details)
  - Invoice metadata
  - Customer details
  - Line-item table
  - Totals
  - Amount in words
  - Signature section
  - Footer badges / notes
"""

import io
import os
import urllib.request
from decimal import Decimal
from typing import Optional

from num2words import num2words
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    HRFlowable,
    Image,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
)
from reportlab.platypus.flowables import BalancedColumns

# ─────────────────── Colour palette ──────────────────────────────────────────
PRIMARY = colors.HexColor("#1a56db")     # deep blue
ACCENT = colors.HexColor("#e8f0fe")     # light blue bg
BORDER = colors.HexColor("#d1d5db")     # light grey
TEXT_DARK = colors.HexColor("#111827")
TEXT_MID = colors.HexColor("#374151")
TEXT_LIGHT = colors.HexColor("#6b7280")
GREEN = colors.HexColor("#16a34a")
WHITE = colors.white


# ─────────────────── Helpers ─────────────────────────────────────────────────

def indian_currency(amount: Decimal) -> str:
    """Format number as INR with Indian comma grouping."""
    amount = float(amount)
    s = f"{amount:,.2f}"
    # Convert to Indian grouping: last three digits then pairs
    parts = s.split(".")
    integer_part = parts[0].replace(",", "")
    decimals = parts[1]
    if len(integer_part) <= 3:
        return f"₹{integer_part}.{decimals}"
    last3 = integer_part[-3:]
    rest = integer_part[:-3]
    groups = []
    while len(rest) > 2:
        groups.append(rest[-2:])
        rest = rest[:-2]
    if rest:
        groups.append(rest)
    groups.reverse()
    result = ",".join(groups) + "," + last3
    return f"₹{result}.{decimals}"


def amount_to_words(amount: Decimal) -> str:
    """Convert a Decimal amount to Indian Rupees in words."""
    try:
        rupees = int(amount)
        paise = round((float(amount) - rupees) * 100)
        words = num2words(rupees, lang="en_IN").title()
        result = f"{words} Rupees"
        if paise:
            paise_words = num2words(paise, lang="en_IN").title()
            result += f" and {paise_words} Paise"
        result += " Only"
        return result
    except Exception:
        return str(amount)


def _fetch_logo(logo_url: Optional[str]) -> Optional[Image]:
    """Download / read a logo and return a ReportLab Image flowable."""
    if not logo_url:
        return None
    try:
        if logo_url.startswith("http"):
            with urllib.request.urlopen(logo_url, timeout=5) as resp:
                data = resp.read()
            buf = io.BytesIO(data)
        elif os.path.exists(logo_url):
            buf = logo_url  # type: ignore[assignment]
        else:
            return None
        img = Image(buf, width=18 * mm, height=18 * mm, kind="proportional")
        return img
    except Exception:
        return None


# ─────────────────── Main generator ──────────────────────────────────────────

def generate_invoice_pdf(invoice) -> bytes:
    """
    Accept an SQLAlchemy Invoice model instance and return raw PDF bytes.
    """
    buf = io.BytesIO()

    doc = BaseDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=15 * mm,
        bottomMargin=15 * mm,
        title=f"Invoice {invoice.invoice_number}",
    )

    frame = Frame(
        doc.leftMargin, doc.bottomMargin,
        doc.width, doc.height,
        id="main",
    )
    doc.addPageTemplates([PageTemplate(id="main", frames=frame)])

    styles = getSampleStyleSheet()
    story = []

    # ── Paragraph styles ────────────────────────────────────────────────────
    h1 = ParagraphStyle("h1", fontName="Helvetica-Bold", fontSize=20,
                        textColor=PRIMARY, leading=24)
    h2 = ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=11,
                        textColor=TEXT_DARK, leading=14)
    normal = ParagraphStyle("norm", fontName="Helvetica", fontSize=9,
                            textColor=TEXT_MID, leading=13)
    small = ParagraphStyle("small", fontName="Helvetica", fontSize=8,
                           textColor=TEXT_LIGHT, leading=11)
    right_bold = ParagraphStyle("rb", fontName="Helvetica-Bold", fontSize=9,
                                textColor=TEXT_DARK, alignment=TA_RIGHT, leading=13)
    center_bold = ParagraphStyle("cb", fontName="Helvetica-Bold", fontSize=9,
                                 textColor=WHITE, alignment=TA_CENTER, leading=13)
    amount_words_style = ParagraphStyle(
        "aw", fontName="Helvetica-Oblique", fontSize=9,
        textColor=GREEN, leading=13,
    )
    footer_style = ParagraphStyle(
        "footer", fontName="Helvetica-Bold", fontSize=8,
        textColor=PRIMARY, alignment=TA_CENTER, leading=11,
    )
    tbl_header = ParagraphStyle("th", fontName="Helvetica-Bold", fontSize=9,
                                textColor=WHITE, alignment=TA_CENTER, leading=12)
    tbl_cell = ParagraphStyle("tc", fontName="Helvetica", fontSize=9,
                              textColor=TEXT_DARK, leading=12)
    tbl_cell_r = ParagraphStyle("tcr", fontName="Helvetica", fontSize=9,
                                textColor=TEXT_DARK, alignment=TA_RIGHT, leading=12)

    page_w = doc.width  # usable width

    # ═══════════════════════ HEADER ═════════════════════════════════════════
    company = invoice.company
    logo_img = _fetch_logo(getattr(company, "logo_url", None))

    if logo_img:
        header_data = [[logo_img, Paragraph(company.name, h1)]]
        header_col_widths = [22 * mm, page_w - 22 * mm]
    else:
        header_data = [[Paragraph(company.name, h1)]]
        header_col_widths = [page_w]

    header_tbl = Table(header_data, colWidths=header_col_widths)
    header_tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(header_tbl)

    if company.reg_number:
        story.append(Paragraph(f"Reg. No: {company.reg_number}", small))
    if company.contact:
        for line in company.contact.split("\n"):
            story.append(Paragraph(line.strip(), small))

    story.append(HRFlowable(width="100%", thickness=2, color=PRIMARY, spaceAfter=4 * mm))

    # ═══════════════════════ INVOICE TITLE BAR ══════════════════════════════
    title_tbl = Table(
        [[Paragraph("TAX INVOICE", ParagraphStyle(
            "ti", fontName="Helvetica-Bold", fontSize=14,
            textColor=WHITE, alignment=TA_CENTER
        ))]],
        colWidths=[page_w],
        rowHeights=[10 * mm],
    )
    title_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PRIMARY),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(title_tbl)
    story.append(Spacer(1, 4 * mm))

    # ═══════════════════════ META (invoice no / date) ════════════════════════
    invoice_date = invoice.date.strftime("%d %B %Y") if invoice.date else ""
    meta_tbl = Table(
        [
            [
                Paragraph("<b>Invoice No:</b>", normal),
                Paragraph(invoice.invoice_number, normal),
                Paragraph("<b>Date:</b>", normal),
                Paragraph(invoice_date, normal),
            ]
        ],
        colWidths=[30 * mm, 60 * mm, 20 * mm, page_w - 110 * mm],
    )
    meta_tbl.setStyle(TableStyle([
        ("LEFTPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))
    story.append(meta_tbl)
    story.append(Spacer(1, 3 * mm))

    # ═══════════════════════ CUSTOMER DETAILS ═══════════════════════════════
    cust_data = [
        [Paragraph("Bill To:", ParagraphStyle(
            "bt", fontName="Helvetica-Bold", fontSize=9,
            textColor=PRIMARY, leading=12
        ))],
        [Paragraph(f"<b>{invoice.customer_name}</b>", h2)],
    ]
    for addr_line in invoice.customer_address.split("\n"):
        cust_data.append([Paragraph(addr_line.strip(), normal)])

    cust_tbl = Table(cust_data, colWidths=[page_w])
    cust_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), ACCENT),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, 0), 4),
        ("BOTTOMPADDING", (0, -1), (-1, -1), 4),
        ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
    ]))
    story.append(cust_tbl)
    story.append(Spacer(1, 5 * mm))

    # ═══════════════════════ ITEMS TABLE ════════════════════════════════════
    col_widths = [12 * mm, page_w - 12 * mm - 25 * mm - 20 * mm - 25 * mm - 30 * mm,
                  25 * mm, 20 * mm, 25 * mm, 30 * mm]

    table_data = [[
        Paragraph("S.No", tbl_header),
        Paragraph("Description", tbl_header),
        Paragraph("Qty", tbl_header),
        Paragraph("Unit", tbl_header),
        Paragraph("Rate (₹)", tbl_header),
        Paragraph("Amount (₹)", tbl_header),
    ]]

    sorted_items = sorted(invoice.items, key=lambda x: x.serial_no)
    for item in sorted_items:
        table_data.append([
            Paragraph(str(item.serial_no), ParagraphStyle(
                "sno", fontName="Helvetica", fontSize=9, alignment=TA_CENTER, leading=12)),
            Paragraph(item.description, tbl_cell),
            Paragraph(str(item.quantity.normalize()), ParagraphStyle(
                "qty", fontName="Helvetica", fontSize=9, alignment=TA_RIGHT, leading=12)),
            Paragraph(item.unit, tbl_cell),
            Paragraph(f"{float(item.rate):,.2f}", tbl_cell_r),
            Paragraph(f"{float(item.total):,.2f}", tbl_cell_r),
        ])

    items_tbl = Table(table_data, colWidths=col_widths, repeatRows=1)
    items_tbl.setStyle(TableStyle([
        # Header row
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, ACCENT]),
        # Grid
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(items_tbl)
    story.append(Spacer(1, 4 * mm))

    # ═══════════════════════ TOTALS ══════════════════════════════════════════
    spacer_col = page_w - 60 * mm - 35 * mm
    totals_data = [
        [
            Paragraph("Subtotal:", right_bold),
            Paragraph(indian_currency(invoice.subtotal), tbl_cell_r),
        ],
        [
            Paragraph("<b>Grand Total:</b>", ParagraphStyle(
                "gt", fontName="Helvetica-Bold", fontSize=10,
                textColor=WHITE, alignment=TA_RIGHT, leading=14)),
            Paragraph(f"<b>{indian_currency(invoice.total)}</b>", ParagraphStyle(
                "gtv", fontName="Helvetica-Bold", fontSize=10,
                textColor=WHITE, alignment=TA_RIGHT, leading=14)),
        ],
    ]
    totals_tbl = Table(
        totals_data,
        colWidths=[60 * mm, 35 * mm],
        hAlign="RIGHT",
    )
    totals_tbl.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, 0), 0.5, BORDER),
        ("BACKGROUND", (0, 1), (-1, 1), PRIMARY),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(totals_tbl)
    story.append(Spacer(1, 3 * mm))

    # ═══════════════════════ AMOUNT IN WORDS ══════════════════════════════
    words = invoice.amount_words or amount_to_words(invoice.total)
    aw_tbl = Table(
        [[Paragraph(f"Amount in Words: <i>{words}</i>", amount_words_style)]],
        colWidths=[page_w],
    )
    aw_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f0fdf4")),
        ("BOX", (0, 0), (-1, -1), 0.5, GREEN),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(aw_tbl)
    story.append(Spacer(1, 10 * mm))

    # ═══════════════════════ SIGNATURE SECTION ═══════════════════════════════
    sig_tbl = Table(
        [["", ""]],
        colWidths=[page_w / 2, page_w / 2],
        rowHeights=[18 * mm],
    )
    sig_tbl.setStyle(TableStyle([
        ("BOX", (0, 0), (0, 0), 0.5, BORDER),
        ("BOX", (1, 0), (1, 0), 0.5, BORDER),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(sig_tbl)

    sig_labels = Table(
        [[
            Paragraph("Customer Signature", small),
            Paragraph(f"For {company.name}", ParagraphStyle(
                "sorg", fontName="Helvetica-Bold", fontSize=8,
                textColor=TEXT_DARK, alignment=TA_RIGHT, leading=11
            )),
        ]],
        colWidths=[page_w / 2, page_w / 2],
    )
    sig_labels.setStyle(TableStyle([
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))
    story.append(sig_labels)
    story.append(Spacer(1, 8 * mm))

    # ═══════════════════════ FOOTER ══════════════════════════════════════════
    story.append(HRFlowable(width="100%", thickness=1, color=BORDER, spaceBefore=2 * mm))

    # per-invoice override, fall back to company default
    effective_footer = invoice.footer_notes or company.footer_notes
    if effective_footer:
        badges = [n.strip() for n in effective_footer.split(",") if n.strip()]
        badge_data = [[Paragraph(b, footer_style) for b in badges]]
        badge_widths = [page_w / len(badges)] * len(badges)
        badge_tbl = Table(badge_data, colWidths=badge_widths, rowHeights=[7 * mm])
        badge_tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), ACCENT),
            ("BOX", (0, 0), (-1, -1), 0.5, PRIMARY),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, PRIMARY),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))
        story.append(Spacer(1, 3 * mm))
        story.append(badge_tbl)

    story.append(Spacer(1, 3 * mm))
    story.append(Paragraph(
        "Thank you for your business!",
        ParagraphStyle("thanks", fontName="Helvetica-Oblique", fontSize=8,
                       textColor=TEXT_LIGHT, alignment=TA_CENTER),
    ))

    doc.build(story)
    buf.seek(0)
    return buf.read()
