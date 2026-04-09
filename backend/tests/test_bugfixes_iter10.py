"""
B2B Intellica Bug Fix Tests - Iteration 10
Testing Prophet/ARIMA ML Training, A/B Testing, and Reports

P0: ML Training with Prophet model works
P0: ML Training with ARIMA model works
P1: A/B Testing returns data from local dataset
P1: Reports Preview returns data
P1: Reports Generate-Advanced creates PDF with content
"""

import pytest
import requests
import hashlib
import os
import time

# Get backend URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://intellica-bi.preview.emergentagent.com')
if BASE_URL.endswith('/'):
    BASE_URL = BASE_URL.rstrip('/')

# Test credentials from the review request
TEST_EMAIL = "vithanasubodhi@gmail.com"
TEST_PASSWORD = "password123"
TEST_REGISTRATION_NO = "REG001"
TEST_TENANT_ID = "82a76186-b645-4133-8d15-5fdd95fce732"


class TestAuth:
    """Authentication helper for getting JWT token"""
    
    @staticmethod
    def get_auth_token():
        """Get JWT token using ZKP authentication flow"""
        # Step 1: Lookup registration number
        lookup_resp = requests.post(
            f"{BASE_URL}/api/auth/lookup-regno",
            json={"email": TEST_EMAIL}
        )
        assert lookup_resp.status_code == 200, f"Lookup failed: {lookup_resp.text}"
        
        # Step 2: Get challenge
        challenge_resp = requests.post(
            f"{BASE_URL}/api/auth/challenge",
            json={"email": TEST_EMAIL, "registration_no": TEST_REGISTRATION_NO}
        )
        assert challenge_resp.status_code == 200, f"Challenge failed: {challenge_resp.text}"
        challenge = challenge_resp.json()["challenge"]
        
        # Step 3: Generate proof (sha256(challenge + sha256(password))[:32])
        password_hash = hashlib.sha256(TEST_PASSWORD.encode()).hexdigest()
        proof = hashlib.sha256((challenge + password_hash).encode()).hexdigest()[:32]
        
        # Step 4: Verify and get token
        verify_resp = requests.post(
            f"{BASE_URL}/api/auth/verify",
            json={
                "email": TEST_EMAIL,
                "registration_no": TEST_REGISTRATION_NO,
                "challenge": challenge,
                "proof": proof
            }
        )
        assert verify_resp.status_code == 200, f"Verify failed: {verify_resp.text}"
        return verify_resp.json()["token"]


@pytest.fixture(scope="module")
def auth_token():
    """Get authentication token for all tests"""
    return TestAuth.get_auth_token()


@pytest.fixture(scope="module")
def auth_headers(auth_token):
    """Get headers with auth token"""
    return {"Authorization": f"Bearer {auth_token}"}


class TestMLTraining:
    """P0: Test ML Training with Prophet and ARIMA models"""
    
    def test_analyze_dataset(self, auth_headers):
        """Test dataset analysis endpoint"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/ml/analyze-dataset",
            headers=auth_headers
        )
        print(f"Analyze dataset response: {response.status_code}")
        
        assert response.status_code == 200, f"Analyze failed: {response.text}"
        data = response.json()
        
        # Verify analysis results
        assert "recommended_model" in data, "Missing recommended_model"
        assert "analysis" in data, "Missing analysis"
        assert "models" in data, "Missing models"
        
        print(f"Recommended model: {data['recommended_model']}")
        print(f"Total records: {data['analysis'].get('total_records', 0)}")
        print(f"Time periods: {data['analysis'].get('time_periods', 0)}")
    
    def test_train_prophet_model(self, auth_headers):
        """P0: Test ML Training with Prophet model"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/ml/train?model_name=Prophet&forecast_periods=6",
            headers=auth_headers
        )
        print(f"Prophet training response: {response.status_code}")
        
        if response.status_code != 200:
            print(f"Prophet training error: {response.text}")
        
        assert response.status_code == 200, f"Prophet training failed: {response.text}"
        data = response.json()
        
        # Verify training results
        assert "model_used" in data, "Missing model_used"
        assert "results" in data, "Missing results"
        assert "Prophet" in data["results"], "Missing Prophet results"
        
        prophet_results = data["results"]["Prophet"]
        assert "predictions" in prophet_results, "Missing predictions"
        assert len(prophet_results["predictions"]) > 0, "No predictions generated"
        
        print(f"Model used: {data['model_used']}")
        print(f"Forecast periods: {data['forecast_periods']}")
        print(f"Prophet predictions count: {len(prophet_results['predictions'])}")
        print(f"First prediction: {prophet_results['predictions'][0]}")
    
    def test_train_arima_model(self, auth_headers):
        """P0: Test ML Training with ARIMA model"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/ml/train?model_name=ARIMA&forecast_periods=6",
            headers=auth_headers
        )
        print(f"ARIMA training response: {response.status_code}")
        
        if response.status_code != 200:
            print(f"ARIMA training error: {response.text}")
        
        assert response.status_code == 200, f"ARIMA training failed: {response.text}"
        data = response.json()
        
        # Verify training results
        assert "model_used" in data, "Missing model_used"
        assert "results" in data, "Missing results"
        assert "ARIMA" in data["results"], "Missing ARIMA results"
        
        arima_results = data["results"]["ARIMA"]
        assert "predictions" in arima_results, "Missing predictions"
        assert len(arima_results["predictions"]) > 0, "No predictions generated"
        
        print(f"Model used: {data['model_used']}")
        print(f"ARIMA predictions count: {len(arima_results['predictions'])}")
        print(f"First prediction: {arima_results['predictions'][0]}")
    
    def test_train_exponential_smoothing_model(self, auth_headers):
        """Test ML Training with Exponential Smoothing model"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/ml/train?model_name=Exponential%20Smoothing&forecast_periods=6",
            headers=auth_headers
        )
        print(f"Exponential Smoothing training response: {response.status_code}")
        
        if response.status_code != 200:
            print(f"Exponential Smoothing training error: {response.text}")
        
        assert response.status_code == 200, f"Exponential Smoothing training failed: {response.text}"
        data = response.json()
        
        # Verify training results
        assert "model_used" in data, "Missing model_used"
        assert "results" in data, "Missing results"
        assert "Exponential Smoothing" in data["results"], "Missing Exponential Smoothing results"
        
        es_results = data["results"]["Exponential Smoothing"]
        assert "predictions" in es_results, "Missing predictions"
        assert len(es_results["predictions"]) > 0, "No predictions generated"
        
        print(f"Model used: {data['model_used']}")
        print(f"ES predictions count: {len(es_results['predictions'])}")


class TestABTesting:
    """P1: Test A/B Testing with local dataset"""
    
    def test_get_filters(self, auth_headers):
        """Test getting filter options for A/B testing"""
        response = requests.get(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/filters",
            headers=auth_headers
        )
        print(f"Filters response: {response.status_code}")
        
        assert response.status_code == 200, f"Filters failed: {response.text}"
        data = response.json()
        
        # Verify filter options
        assert "regions" in data, "Missing regions"
        assert len(data["regions"]) > 0, "No regions found"
        
        print(f"Available regions: {data['regions'][:5]}")
        print(f"Available brands: {data.get('brands', [])[:5]}")
        
        return data
    
    def test_ab_test_region_comparison(self, auth_headers):
        """P1: Test A/B Testing with Region comparison"""
        # First get available regions
        filters_resp = requests.get(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/filters",
            headers=auth_headers
        )
        assert filters_resp.status_code == 200
        filters = filters_resp.json()
        
        regions = filters.get("regions", [])
        assert len(regions) >= 2, f"Need at least 2 regions, found: {regions}"
        
        # Use first two regions for comparison
        region_a = regions[0]
        region_b = regions[1]
        
        print(f"Testing A/B comparison: {region_a} vs {region_b}")
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/ab-test",
            params={
                "group_a_field": "Region",
                "group_a_value": region_a,
                "group_b_field": "Region",
                "group_b_value": region_b,
                "metric": "Net_Sales_Qty"
            },
            headers=auth_headers
        )
        print(f"A/B Test response: {response.status_code}")
        
        if response.status_code != 200:
            print(f"A/B Test error: {response.text}")
        
        assert response.status_code == 200, f"A/B Test failed: {response.text}"
        data = response.json()
        
        # Verify A/B test results
        assert "group_a" in data, "Missing group_a"
        assert "group_b" in data, "Missing group_b"
        assert "test_results" in data, "Missing test_results"
        
        # Verify group data has actual values
        assert data["group_a"]["count"] > 0, f"Group A has no data: {data['group_a']}"
        assert data["group_b"]["count"] > 0, f"Group B has no data: {data['group_b']}"
        
        # Verify statistical results
        test_results = data["test_results"]
        assert "t_statistic" in test_results, "Missing t_statistic"
        assert "p_value" in test_results, "Missing p_value"
        assert "cohens_d" in test_results, "Missing cohens_d"
        assert "effect_size" in test_results, "Missing effect_size"
        
        print(f"Group A ({region_a}): count={data['group_a']['count']}, mean={data['group_a']['mean']}")
        print(f"Group B ({region_b}): count={data['group_b']['count']}, mean={data['group_b']['mean']}")
        print(f"T-statistic: {test_results['t_statistic']}")
        print(f"P-value: {test_results['p_value']}")
        print(f"Effect size: {test_results['effect_size']}")
        print(f"Significant: {test_results['significant']}")
        print(f"Data source: {data.get('data_source', 'unknown')}")


class TestReports:
    """P1: Test Reports Preview and Generate-Advanced"""
    
    def test_reports_preview(self, auth_headers):
        """P1: Test Reports Preview returns data"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/reports/preview",
            json={
                "report_type": "sales_performance",
                "period": "current_month",
                "region": "all",
                "brand": "all"
            },
            headers=auth_headers
        )
        print(f"Reports preview response: {response.status_code}")
        
        if response.status_code != 200:
            print(f"Reports preview error: {response.text}")
        
        assert response.status_code == 200, f"Reports preview failed: {response.text}"
        data = response.json()
        
        # Verify preview data
        assert "summary" in data, "Missing summary"
        assert "top_regions" in data, "Missing top_regions"
        assert "top_brands" in data, "Missing top_brands"
        
        # Verify data is not empty
        summary = data["summary"]
        assert summary.get("total_sales", 0) > 0, f"No sales data in preview: {summary}"
        assert summary.get("record_count", 0) > 0, f"No records in preview: {summary}"
        
        print(f"Total sales: {summary.get('total_sales', 0)}")
        print(f"Record count: {summary.get('record_count', 0)}")
        print(f"Top regions: {len(data.get('top_regions', []))}")
        print(f"Top brands: {len(data.get('top_brands', []))}")
        print(f"Data source: {data.get('data_source', 'unknown')}")
    
    def test_reports_generate_advanced_pdf(self, auth_headers):
        """P1: Test Reports Generate-Advanced creates PDF with content"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/reports/generate-advanced",
            json={
                "report_type": "sales_performance",
                "format": "pdf",
                "period": "current_month",
                "region": "all",
                "brand": "all",
                "include_charts": True
            },
            headers=auth_headers
        )
        print(f"Generate-advanced PDF response: {response.status_code}")
        
        if response.status_code != 200:
            print(f"Generate-advanced error: {response.text}")
        
        assert response.status_code == 200, f"Generate-advanced failed: {response.text}"
        
        # Verify PDF content
        content = response.content
        assert len(content) > 1000, f"PDF too small ({len(content)} bytes), likely empty"
        
        # Check PDF header
        assert content[:4] == b'%PDF', "Response is not a valid PDF"
        
        print(f"PDF size: {len(content)} bytes")
        print(f"PDF header: {content[:20]}")
    
    def test_reports_download_pdf(self, auth_headers):
        """Test Reports Download endpoint"""
        response = requests.get(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/reports/download/pdf",
            headers=auth_headers
        )
        print(f"Download PDF response: {response.status_code}")
        
        if response.status_code != 200:
            print(f"Download PDF error: {response.text}")
        
        assert response.status_code == 200, f"Download PDF failed: {response.text}"
        
        # Verify PDF content
        content = response.content
        assert len(content) > 500, f"PDF too small ({len(content)} bytes)"
        assert content[:4] == b'%PDF', "Response is not a valid PDF"
        
        print(f"Downloaded PDF size: {len(content)} bytes")
    
    def test_reports_generate_all_types(self, auth_headers):
        """Test all 6 report types generate unique PDFs"""
        report_types = [
            "sales_performance",
            "regional_analysis",
            "brand_performance",
            "dealer_analysis",
            "executive_summary",
            "forecast_report"
        ]
        
        pdf_hashes = {}
        
        for report_type in report_types:
            response = requests.post(
                f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/reports/generate-advanced",
                json={
                    "report_type": report_type,
                    "format": "pdf",
                    "region": "all",
                    "brand": "all"
                },
                headers=auth_headers
            )
            
            assert response.status_code == 200, f"{report_type} failed: {response.text}"
            
            content = response.content
            assert len(content) > 1000, f"{report_type} PDF too small"
            assert content[:4] == b'%PDF', f"{report_type} not a valid PDF"
            
            # Calculate hash
            pdf_hash = hashlib.md5(content).hexdigest()
            pdf_hashes[report_type] = pdf_hash
            
            print(f"{report_type}: {len(content)} bytes, hash={pdf_hash[:8]}")
        
        # Verify all PDFs are unique
        unique_hashes = set(pdf_hashes.values())
        assert len(unique_hashes) == len(report_types), f"Some reports have identical content: {pdf_hashes}"
        
        print(f"All {len(report_types)} report types generate unique PDFs")


class TestOverview:
    """Test tenant overview endpoint"""
    
    def test_tenant_overview(self, auth_headers):
        """Test tenant overview returns data from local dataset"""
        response = requests.get(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/overview",
            headers=auth_headers
        )
        print(f"Overview response: {response.status_code}")
        
        assert response.status_code == 200, f"Overview failed: {response.text}"
        data = response.json()
        
        # Verify KPIs
        assert "kpis" in data, "Missing kpis"
        kpis = data["kpis"]
        
        assert kpis.get("total_sales", 0) > 0, f"No sales data: {kpis}"
        assert kpis.get("records_count", 0) > 0, f"No records: {kpis}"
        
        print(f"Total sales: {kpis.get('total_sales', 0)}")
        print(f"Records count: {kpis.get('records_count', 0)}")
        print(f"Top region: {kpis.get('top_region', 'N/A')}")
        print(f"Top product: {kpis.get('top_product', 'N/A')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
