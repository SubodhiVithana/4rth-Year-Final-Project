#!/usr/bin/env python3
"""
B2B Intellica Backend API Testing Suite
Tests all authentication, common dashboard, and tenant-specific endpoints
"""

import requests
import sys
import json
from datetime import datetime
import hashlib
import secrets

class B2BIntellicaAPITester:
    def __init__(self, base_url="https://ml-forecasting-test.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tenant_id = None
        self.user_id = None
        self.private_key = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log(self, message, level="INFO"):
        """Log test messages"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        self.log(f"Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}", "PASS")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}", "FAIL")
                self.log(f"   Response: {response.text[:200]}", "FAIL")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False, {}

        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}", "ERROR")
            self.failed_tests.append({
                "test": name,
                "error": str(e)
            })
            return False, {}

    def generate_proof(self, challenge, private_key):
        """Generate ZKP proof (simulated)"""
        public_key = hashlib.sha256(private_key.encode()).hexdigest()
        proof = hashlib.sha256((challenge + public_key).encode()).hexdigest()[:32]
        return proof

    def test_health_endpoints(self):
        """Test basic health endpoints"""
        self.log("=== Testing Health Endpoints ===")
        
        # Test root endpoint
        self.run_test("Root Endpoint", "GET", "", 200)
        
        # Test health endpoint
        self.run_test("Health Check", "GET", "health", 200)

    def test_signup_flow(self):
        """Test complete signup flow"""
        self.log("=== Testing Signup Flow ===")
        
        # Generate unique test data
        timestamp = datetime.now().strftime("%H%M%S")
        signup_data = {
            "company_name": f"Test Manufacturing {timestamp}",
            "registration_no": f"REG{timestamp}",
            "industry": "Electronics Manufacturing",
            "region": "Western Province",
            "admin_name": f"Test Admin {timestamp}",
            "admin_email": f"admin{timestamp}@testcompany.com"
        }
        
        success, response = self.run_test(
            "Signup - Create Workspace",
            "POST",
            "auth/signup",
            200,
            data=signup_data
        )
        
        if success and response:
            self.tenant_id = response.get('tenant', {}).get('id')
            self.user_id = response.get('user', {}).get('id')
            self.private_key = response.get('private_key')
            self.log(f"   Tenant ID: {self.tenant_id}")
            self.log(f"   Private Key: {self.private_key[:20]}...")
            return True
        return False

    def test_login_flow(self):
        """Test ZKP authentication flow"""
        if not self.tenant_id or not self.private_key:
            self.log("❌ Cannot test login - missing signup data", "ERROR")
            return False
            
        self.log("=== Testing Login Flow ===")
        
        # Step 1: Get challenge
        challenge_data = {
            "email": f"admin{datetime.now().strftime('%H%M%S')}@testcompany.com",
            "tenant_id": self.tenant_id
        }
        
        success, response = self.run_test(
            "Login - Get Challenge",
            "POST",
            "auth/challenge",
            200,
            data=challenge_data
        )
        
        if not success:
            return False
            
        challenge = response.get('challenge')
        if not challenge:
            self.log("❌ No challenge received", "ERROR")
            return False
            
        # Step 2: Generate proof and verify
        proof = self.generate_proof(challenge, self.private_key)
        verify_data = {
            "email": challenge_data["email"],
            "tenant_id": self.tenant_id,
            "challenge": challenge,
            "proof": proof
        }
        
        success, response = self.run_test(
            "Login - Verify Proof",
            "POST",
            "auth/verify",
            200,
            data=verify_data
        )
        
        if success and response:
            self.token = response.get('token')
            self.log(f"   JWT Token received: {self.token[:20]}...")
            return True
        return False

    def test_common_dashboard_apis(self):
        """Test common dashboard endpoints"""
        if not self.token:
            self.log("❌ Cannot test common APIs - not authenticated", "ERROR")
            return False
            
        self.log("=== Testing Common Dashboard APIs ===")
        
        endpoints = [
            ("Industry Trends", "common/industry-trends"),
            ("Global Forecast", "common/global-forecast"),
            ("Top Categories", "common/top-categories"),
            ("Top Regions", "common/top-regions"),
            ("Platform Health", "common/platform-health"),
            ("Announcements", "common/announcements")
        ]
        
        all_passed = True
        for name, endpoint in endpoints:
            success, _ = self.run_test(name, "GET", endpoint, 200)
            if not success:
                all_passed = False
                
        return all_passed

    def test_tenant_apis(self):
        """Test tenant-specific endpoints"""
        if not self.token or not self.tenant_id:
            self.log("❌ Cannot test tenant APIs - missing auth/tenant data", "ERROR")
            return False
            
        self.log("=== Testing Tenant APIs ===")
        
        # Test tenant list
        self.run_test("Get User Tenants", "GET", "tenants", 200)
        
        # Test tenant overview
        self.run_test(
            "Tenant Overview", 
            "GET", 
            f"tenant/{self.tenant_id}/overview", 
            200
        )
        
        # Test sales details with pagination
        self.run_test(
            "Sales Details", 
            "GET", 
            f"tenant/{self.tenant_id}/sales/details?page=1&page_size=10", 
            200
        )
        
        # Test data quality
        self.run_test(
            "Data Quality", 
            "GET", 
            f"tenant/{self.tenant_id}/data-quality", 
            200
        )
        
        # Test forecasting
        self.run_test(
            "Tenant Forecast", 
            "GET", 
            f"tenant/{self.tenant_id}/forecast", 
            200
        )
        
        # Test activity log
        self.run_test(
            "Activity Log", 
            "GET", 
            f"tenant/{self.tenant_id}/activity", 
            200
        )
        
        # Test user profile
        self.run_test("User Profile", "GET", "user/profile", 200)

    def test_advanced_features(self):
        """Test advanced features like training and reports"""
        if not self.token or not self.tenant_id:
            self.log("❌ Cannot test advanced features - missing auth data", "ERROR")
            return False
            
        self.log("=== Testing Advanced Features ===")
        
        # Test local training
        self.run_test(
            "Local Model Training", 
            "POST", 
            f"tenant/{self.tenant_id}/train", 
            200
        )
        
        # Test federated round
        self.run_test(
            "Join Federated Round", 
            "POST", 
            f"tenant/{self.tenant_id}/federate", 
            200
        )
        
        # Test report generation
        report_data = {
            "tenant_id": self.tenant_id,
            "report_type": "summary"
        }
        self.run_test(
            "Generate Report", 
            "POST", 
            f"tenant/{self.tenant_id}/reports/generate", 
            200,
            data=report_data
        )

    def run_all_tests(self):
        """Run complete test suite"""
        self.log("🚀 Starting B2B Intellica API Test Suite")
        self.log(f"Testing against: {self.base_url}")
        
        # Test basic health
        self.test_health_endpoints()
        
        # Test authentication flow
        if self.test_signup_flow():
            if self.test_login_flow():
                # Test authenticated endpoints
                self.test_common_dashboard_apis()
                self.test_tenant_apis()
                self.test_advanced_features()
        
        # Print summary
        self.log("=" * 50)
        self.log(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.failed_tests:
            self.log("❌ Failed Tests:")
            for failure in self.failed_tests:
                self.log(f"   - {failure.get('test', 'Unknown')}: {failure}")
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        self.log(f"✅ Success Rate: {success_rate:.1f}%")
        
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "failed_tests": len(self.failed_tests),
            "success_rate": success_rate,
            "failures": self.failed_tests
        }

def main():
    """Main test execution"""
    tester = B2BIntellicaAPITester()
    results = tester.run_all_tests()
    
    # Return appropriate exit code
    return 0 if results["failed_tests"] == 0 else 1

if __name__ == "__main__":
    sys.exit(main())