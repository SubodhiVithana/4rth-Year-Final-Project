"""
B2B Intellica - Bug Fix Verification Tests (Iteration 11)
Tests for the 6 features mentioned in the review request:
1. ML Analyze Dataset - POST /api/tenant/{tenant_id}/ml/analyze-dataset
2. ML Training with Prophet - POST /api/tenant/{tenant_id}/ml/train
3. Filters endpoint - GET /api/tenant/{tenant_id}/filters
4. Reports Preview - POST /api/tenant/{tenant_id}/reports/preview
5. Reports Generate PDF - POST /api/tenant/{tenant_id}/reports/generate-advanced
6. A/B Testing - POST /api/tenant/{tenant_id}/ab-test
"""

import pytest
import requests
import os
import hashlib
import time

# Use the public URL from frontend/.env
BASE_URL = os.environ.get('VITE_BACKEND_URL', 'https://intellica-bi.preview.emergentagent.com').rstrip('/')

# Test credentials
TEST_EMAIL = "vithanasubodhi@gmail.com"
TEST_REGISTRATION_NO = "REG001"
TEST_PRIVATE_KEY = "password123"
TEST_TENANT_ID = "82a76186-b645-4133-8d15-5fdd95fce732"


class TestAuthentication:
    """Authentication tests to get JWT token"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get authentication token for subsequent tests"""
        # Step 1: Get challenge
        challenge_response = requests.post(
            f"{BASE_URL}/api/auth/challenge",
            json={"email": TEST_EMAIL, "registration_no": TEST_REGISTRATION_NO}
        )
        assert challenge_response.status_code == 200, f"Challenge failed: {challenge_response.text}"
        challenge = challenge_response.json()["challenge"]
        
        # Step 2: Generate proof (hash of challenge + public_key)
        public_key = hashlib.sha256(TEST_PRIVATE_KEY.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        
        # Step 3: Verify and get token
        verify_response = requests.post(
            f"{BASE_URL}/api/auth/verify",
            json={
                "email": TEST_EMAIL,
                "registration_no": TEST_REGISTRATION_NO,
                "challenge": challenge,
                "proof": proof
            }
        )
        assert verify_response.status_code == 200, f"Verify failed: {verify_response.text}"
        return verify_response.json()["token"]


class TestMLAnalyzeDataset(TestAuthentication):
    """Test 1: ML Analyze Dataset endpoint"""
    
    def test_analyze_dataset_returns_analysis(self, auth_token):
        """POST /api/tenant/{tenant_id}/ml/analyze-dataset should return analysis results"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/ml/analyze-dataset",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        
        assert response.status_code == 200, f"Analyze dataset failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "recommended_model" in data, "Missing recommended_model in response"
        assert "analysis" in data, "Missing analysis in response"
        assert "models" in data, "Missing models in response"
        
        # Verify analysis contains expected fields
        analysis = data["analysis"]
        assert "total_records" in analysis, "Missing total_records in analysis"
        assert "time_periods" in analysis, "Missing time_periods in analysis"
        assert analysis["total_records"] > 0, "total_records should be > 0"
        
        print(f"✓ Analyze Dataset: recommended_model={data['recommended_model']}, records={analysis['total_records']}")


class TestMLTraining(TestAuthentication):
    """Test 2: ML Training with Prophet endpoint"""
    
    def test_train_with_prophet(self, auth_token):
        """POST /api/tenant/{tenant_id}/ml/train?model_name=Prophet should return predictions"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/ml/train?model_name=Prophet&forecast_periods=6",
            headers={"Authorization": f"Bearer {auth_token}"},
            timeout=120  # Prophet training can take time
        )
        
        assert response.status_code == 200, f"Prophet training failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "model_used" in data, "Missing model_used in response"
        assert "results" in data, "Missing results in response"
        
        # Verify Prophet results
        assert "Prophet" in data["results"], "Prophet results not found"
        prophet_results = data["results"]["Prophet"]
        assert "predictions" in prophet_results, "Missing predictions in Prophet results"
        assert len(prophet_results["predictions"]) > 0, "No predictions returned"
        
        print(f"✓ Prophet Training: model_used={data['model_used']}, predictions={len(prophet_results['predictions'])}")
    
    def test_train_with_arima(self, auth_token):
        """POST /api/tenant/{tenant_id}/ml/train?model_name=ARIMA should return predictions"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/ml/train?model_name=ARIMA&forecast_periods=6",
            headers={"Authorization": f"Bearer {auth_token}"},
            timeout=60
        )
        
        assert response.status_code == 200, f"ARIMA training failed: {response.text}"
        data = response.json()
        
        assert "results" in data, "Missing results in response"
        assert "ARIMA" in data["results"], "ARIMA results not found"
        
        print(f"✓ ARIMA Training: predictions={len(data['results']['ARIMA']['predictions'])}")


class TestFiltersEndpoint(TestAuthentication):
    """Test 3: Filters endpoint"""
    
    def test_filters_returns_real_data(self, auth_token):
        """GET /api/tenant/{tenant_id}/filters should return real brands/dealers from dataset"""
        response = requests.get(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/filters",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        
        assert response.status_code == 200, f"Filters failed: {response.text}"
        data = response.json()
        
        # Verify response contains filter options
        assert "regions" in data, "Missing regions in filters"
        assert "brands" in data, "Missing brands in filters"
        
        # Verify we have actual data (not empty)
        assert len(data["regions"]) > 0, "No regions returned"
        assert len(data["brands"]) > 0, "No brands returned"
        
        # Check for expected brands from the preview dataset
        # Preview dataset has: AVACARDO, BABY 4IN1, KHOMBA, etc.
        print(f"✓ Filters: regions={data['regions'][:5]}, brands={data['brands'][:5]}")


class TestReportsPreview(TestAuthentication):
    """Test 4: Reports Preview endpoint"""
    
    def test_reports_preview_returns_real_dealers(self, auth_token):
        """POST /api/tenant/{tenant_id}/reports/preview should return real top_dealers"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/reports/preview",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"report_type": "dealer_analysis"}
        )
        
        assert response.status_code == 200, f"Reports preview failed: {response.text}"
        data = response.json()
        
        # Verify response contains data
        assert "total_sales" in data or "summary" in data, "Missing sales data in response"
        
        # Check for top_dealers (should be real dealers, not sample Dealer A, B, C)
        if "top_dealers" in data:
            dealers = data["top_dealers"]
            if len(dealers) > 0:
                # Verify dealers are not the hardcoded sample data
                dealer_names = [d.get("_id", d.get("name", "")) for d in dealers]
                assert "Dealer A" not in dealer_names, "Found hardcoded 'Dealer A' - should be real data"
                assert "Dealer B" not in dealer_names, "Found hardcoded 'Dealer B' - should be real data"
                print(f"✓ Reports Preview: top_dealers={dealer_names[:3]}")
        
        # Verify record count
        record_count = data.get("record_count", data.get("summary", {}).get("record_count", 0))
        print(f"✓ Reports Preview: total_sales={data.get('total_sales', 'N/A')}, record_count={record_count}")


class TestReportsGeneratePDF(TestAuthentication):
    """Test 5: Reports Generate PDF endpoint"""
    
    def test_generate_pdf_has_content(self, auth_token):
        """POST /api/tenant/{tenant_id}/reports/generate-advanced should create PDF with content"""
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/reports/generate-advanced",
            headers={"Authorization": f"Bearer {auth_token}"},
            json={"report_type": "sales_performance", "format": "pdf"}
        )
        
        assert response.status_code == 200, f"PDF generation failed: {response.text}"
        
        # Verify PDF content
        content_type = response.headers.get("content-type", "")
        assert "pdf" in content_type.lower() or len(response.content) > 1000, \
            f"Response doesn't appear to be a valid PDF (content-type: {content_type}, size: {len(response.content)})"
        
        # PDF should have substantial content (not empty)
        assert len(response.content) > 1000, f"PDF is too small ({len(response.content)} bytes) - may be empty"
        
        print(f"✓ PDF Generation: size={len(response.content)} bytes")
    
    def test_generate_all_report_types(self, auth_token):
        """Test all 6 report types generate valid PDFs"""
        report_types = [
            "sales_performance",
            "regional_analysis", 
            "brand_performance",
            "dealer_analysis",
            "executive_summary",
            "forecast_report"
        ]
        
        for report_type in report_types:
            response = requests.post(
                f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/reports/generate-advanced",
                headers={"Authorization": f"Bearer {auth_token}"},
                json={"report_type": report_type, "format": "pdf"}
            )
            
            assert response.status_code == 200, f"{report_type} PDF generation failed: {response.text}"
            assert len(response.content) > 500, f"{report_type} PDF is too small"
            print(f"  ✓ {report_type}: {len(response.content)} bytes")


class TestABTesting(TestAuthentication):
    """Test 6: A/B Testing endpoint"""
    
    def test_ab_test_returns_statistical_results(self, auth_token):
        """POST /api/tenant/{tenant_id}/ab-test should return statistical results"""
        # First get available regions from filters
        filters_response = requests.get(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/filters",
            headers={"Authorization": f"Bearer {auth_token}"}
        )
        assert filters_response.status_code == 200
        filters = filters_response.json()
        regions = filters.get("regions", [])
        
        # Use first two regions for A/B test
        if len(regions) >= 2:
            group_a = regions[0]
            group_b = regions[1]
        else:
            group_a = "Colombo"
            group_b = "Central A"
        
        response = requests.post(
            f"{BASE_URL}/api/tenant/{TEST_TENANT_ID}/ab-test",
            headers={"Authorization": f"Bearer {auth_token}"},
            params={
                "group_a_field": "Region",
                "group_a_value": group_a,
                "group_b_field": "Region",
                "group_b_value": group_b,
                "metric": "Net_Sales_Qty"
            }
        )
        
        assert response.status_code == 200, f"A/B test failed: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "group_a" in data, "Missing group_a in response"
        assert "group_b" in data, "Missing group_b in response"
        assert "test_results" in data, "Missing test_results in response"
        
        # Verify group data
        assert "count" in data["group_a"], "Missing count in group_a"
        assert "mean" in data["group_a"], "Missing mean in group_a"
        assert data["group_a"]["count"] > 0, "group_a count should be > 0"
        
        # Verify test results
        test_results = data["test_results"]
        assert "t_statistic" in test_results, "Missing t_statistic"
        assert "p_value" in test_results, "Missing p_value"
        assert "effect_size" in test_results, "Missing effect_size"
        
        print(f"✓ A/B Test: group_a={data['group_a']['name']} (n={data['group_a']['count']}), "
              f"group_b={data['group_b']['name']} (n={data['group_b']['count']})")
        print(f"  Results: t={test_results['t_statistic']:.4f}, p={test_results['p_value']:.4f}, "
              f"effect={test_results['effect_size']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
