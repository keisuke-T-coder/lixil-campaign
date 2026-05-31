const SHEETS = {
  SALES: '販売記録',
  CAMPAIGNS: 'キャンペーンマスタ',
  PRODUCTS: '商品マスタ',
  STAFF: '担当者マスタ',
};

const HEADERS = {
  [SHEETS.SALES]: [
    'ID',
    '登録日時',
    'キャンペーンID',
    'キャンペーン名',
    '販売日',
    '担当者名',
    '商品カテゴリ',
    '商品名',
    '品番',
    '数量',
    '商品定価',
    '値引率',
    '販売金額',
    '使用年数',
    '交換理由',
    '備考',
  ],
  [SHEETS.CAMPAIGNS]: [
    'キャンペーンID',
    'キャンペーン名',
    '開始日',
    '終了日',
    '開催区分',
    'ステータス',
    '表示順',
    '備考',
  ],
  [SHEETS.PRODUCTS]: [
    '品番',
    '商品名',
    '商品カテゴリ',
    '商品定価',
    'キャンペーン区分',
    '有効フラグ',
  ],
  [SHEETS.STAFF]: ['担当者名', '表示順', '有効フラグ'],
};

const STAFF_SEED = [
  ['南', 1, true],
  ['新田', 2, true],
  ['徳重', 3, true],
];

const CAMPAIGN_SEED = [
  ['2026_SUMMER', '2026 夏キャンペーン', '2026-06-01', '2026-08-31', '夏', '開催中', 1, ''],
];

const PRODUCT_SEED = [
  ['SATIS_S', 'サティスSタイプ', 'トイレ', 0, 'トイレ販売金額', true],
  ['SATIS_G', 'サティスGタイプ', 'トイレ', 342000, 'トイレ販売金額', true],
  ['SATIS_X', 'サティスXタイプ', 'トイレ', 0, 'トイレ販売金額', true],
  ['AMEJU_INTEGRATED', 'アメージュ一体型', 'トイレ', 128000, 'トイレ販売金額', true],
  ['AMEJU_3SET', 'アメージュ三点式', 'トイレ', 0, 'トイレ販売金額', true],
  ['PLEAT', 'プレアス', 'トイレ', 218000, 'トイレ販売金額', true],
  ['CW-PASSO', 'Passoシリーズ', 'トイレ', 0, 'トイレ販売金額', true],
  ['CW-KA', 'シートタイプ', 'トイレ', 92000, 'トイレ販売金額', true],
  ['CW-KB', 'KBシリーズ', 'トイレ', 0, 'トイレ販売金額', true],
  ['CW-VA', 'VAシリーズ', 'トイレ', 0, 'トイレ販売金額', true],
  ['CW-OTHER', 'シートタイプ その他', 'トイレ', 0, 'トイレ販売金額', true],
  ['TOILET-OTHER', 'その他', 'トイレ', 0, 'トイレ販売金額', true],
  ['CWA-23', '脱臭カートリッジ', '脱臭', 3000, '脱臭', true],
  ['CWA-29', '脱臭カートリッジ', '脱臭', 3000, '脱臭', true],
  ['CWA-33', '脱臭カートリッジ', '脱臭', 3000, '脱臭', true],
  ['CWA-342', '脱臭カートリッジ', '脱臭', 3000, '脱臭', true],
  ['SPA-U', 'エコアクアシャワーSPA U', 'エコアクア', 45000, 'エコアクア', true],
  ['ECOAQUA-PLUS', 'エコアクアplus', 'エコアクア', 38000, 'エコアクア', true],
];

function initializeSpreadsheet() {
  Object.keys(SHEETS).forEach(function (key) {
    const sheetName = SHEETS[key];
    const sheet = getOrCreateSheet(sheetName);
    ensureHeaders(sheet, HEADERS[sheetName]);
  });
  seedMasterData();
  return jsonResponse({ ok: true, message: 'initialized' });
}

function getOrCreateSheet(sheetName) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
  }
  return sheet;
}

function ensureHeaders(sheet, headers) {
  const lastColumn = Math.max(sheet.getLastColumn(), 1);
  const currentHeaders = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].filter(String);

  if (currentHeaders.length === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    return;
  }

  const missingHeaders = headers.filter(function (header) {
    return currentHeaders.indexOf(header) === -1;
  });

  if (missingHeaders.length > 0) {
    sheet
      .getRange(1, currentHeaders.length + 1, 1, missingHeaders.length)
      .setValues([missingHeaders]);
  }
  sheet.setFrozenRows(1);
}

function seedMasterData() {
  appendMissingRows(SHEETS.STAFF, HEADERS[SHEETS.STAFF], STAFF_SEED, '担当者名');
  appendMissingRows(SHEETS.CAMPAIGNS, HEADERS[SHEETS.CAMPAIGNS], CAMPAIGN_SEED, 'キャンペーンID');
  appendMissingRows(SHEETS.PRODUCTS, HEADERS[SHEETS.PRODUCTS], PRODUCT_SEED, '品番');
}

function appendMissingRows(sheetName, headers, rows, keyHeader) {
  const sheet = getOrCreateSheet(sheetName);
  ensureHeaders(sheet, headers);

  const values = sheet.getDataRange().getValues();
  const currentHeaders = values[0];
  const keyIndex = currentHeaders.indexOf(keyHeader);
  const existingKeys = values.slice(1).map(function (row) {
    return row[keyIndex];
  });

  const rowsToAppend = rows.filter(function (row) {
    const seedKey = row[headers.indexOf(keyHeader)];
    return existingKeys.indexOf(seedKey) === -1;
  });

  if (rowsToAppend.length === 0) {
    return;
  }

  const normalizedRows = rowsToAppend.map(function (row) {
    return currentHeaders.map(function (header) {
      const seedIndex = headers.indexOf(header);
      return seedIndex === -1 ? '' : row[seedIndex];
    });
  });

  sheet.getRange(sheet.getLastRow() + 1, 1, normalizedRows.length, currentHeaders.length).setValues(normalizedRows);
}

function doGet(e) {
  initializeSpreadsheet();
  const action = e && e.parameter && e.parameter.action ? e.parameter.action : 'list';

  if (action === 'initialize') {
    return jsonResponse({ ok: true, message: 'initialized' });
  }

  return jsonResponse({
    ok: true,
    campaigns: readObjects(SHEETS.CAMPAIGNS),
    products: readObjects(SHEETS.PRODUCTS),
    staff: readObjects(SHEETS.STAFF),
    sales: readObjects(SHEETS.SALES),
  });
}

function doPost(e) {
  initializeSpreadsheet();
  const payload = e && e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};

  if (payload.action === 'create') {
    const record = payload.data || {};
    const activeCampaign = getActiveCampaign();
    const row = {
      ID: Utilities.getUuid(),
      登録日時: new Date(),
      キャンペーンID: activeCampaign['キャンペーンID'],
      キャンペーン名: activeCampaign['キャンペーン名'],
      販売日: record['販売日'] || '',
      担当者名: record['担当者名'] || '',
      商品カテゴリ: record['商品カテゴリ'] || '',
      商品名: record['商品名'] || '',
      品番: record['品番'] || '',
      数量: Number(record['数量'] || 1),
      商品定価: Number(record['商品定価'] || record['販売金額'] || 0),
      値引率: record['値引率'] || '',
      販売金額: Number(record['販売金額'] || 0),
      使用年数: record['使用年数'] || '',
      交換理由: record['交換理由'] || '',
      備考: record['備考'] || '',
    };
    appendObject(SHEETS.SALES, HEADERS[SHEETS.SALES], row);
    return jsonResponse({ ok: true, record: row });
  }

  return jsonResponse({ ok: true, message: 'no action' });
}

function readObjects(sheetName) {
  const sheet = getOrCreateSheet(sheetName);
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) {
    return [];
  }

  const headers = values[0];
  return values.slice(1).map(function (row) {
    return headers.reduce(function (object, header, index) {
      object[header] = row[index];
      return object;
    }, {});
  });
}

function appendObject(sheetName, headers, object) {
  const sheet = getOrCreateSheet(sheetName);
  ensureHeaders(sheet, headers);
  const currentHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const row = currentHeaders.map(function (header) {
    return object[header] !== undefined ? object[header] : '';
  });
  sheet.appendRow(row);
}

function getActiveCampaign() {
  const campaigns = readObjects(SHEETS.CAMPAIGNS);
  return campaigns.find(function (campaign) {
    return campaign['ステータス'] === '開催中';
  }) || campaigns[0] || {};
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
